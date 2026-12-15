import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

// Point ESLIDER_PGLITE_MODULE at a local PGlite ESM module to run without Supabase.
const pgliteModule = process.env.ESLIDER_PGLITE_MODULE
const migration = await readFile(new URL('../supabase/migrations/20261215_module_attendance_grades.sql', import.meta.url), 'utf8')
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`

test('guarda solo la asistencia del ciclo y manual con su selección explícita', {
  skip: !pgliteModule && 'Define ESLIDER_PGLITE_MODULE con la URL local del módulo de PGlite.',
}, async () => {
  const { PGlite } = await import(pgliteModule)
  const db = new PGlite()
  try {
    await db.exec(`
      create role authenticated;
      create role anon;
      create table formation_study_cycle_modules (
        study_cycle_id uuid, module_id uuid, primary key (study_cycle_id, module_id)
      );
      create table class_sessions (id uuid primary key, session_date date, notes text);
      create table formation_enrollments (id uuid primary key, person_id uuid, notes text);
      create table formation_module_enrollments (
        id uuid primary key, enrollment_id uuid, module_id uuid, study_cycle_id uuid,
        status text, enrollment_type text, final_grade numeric
      );
      create table attendance (session_id uuid, person_id uuid, status text, notes text, unique(session_id, person_id));
      create table formation_assessment_plans (id uuid, module_id uuid, scale_max numeric, is_active boolean);
      create table formation_assessment_components (plan_id uuid, component_key text, weight numeric, is_active boolean);
      create table formation_assessment_scores (module_enrollment_id uuid, score numeric, feedback text);
      create function has_module_write_permission(text) returns boolean language sql stable
        as $$ select coalesce(current_setting('test.can_write', true) = 'on' and $1 = 'formation', false) $$;
      insert into formation_study_cycle_modules values ('${id(1)}', '${id(10)}'), ('${id(2)}', '${id(10)}');
      insert into formation_assessment_plans values ('${id(11)}', '${id(10)}', 20, true);
      insert into formation_assessment_components values ('${id(11)}', 'attendance', 30, true);
      insert into class_sessions values
        ('${id(21)}', '2026-11-01', 'Observación histórica del culto'),
        ('${id(22)}', '2026-11-08', null),
        ('${id(23)}', '2026-11-15', null),
        ('${id(24)}', '2026-11-22', null),
        ('${id(25)}', '2026-11-30', null),
        ('${id(26)}', '2026-12-01', null);
      insert into formation_enrollments
        select format('00000000-0000-0000-0000-%s', lpad(n::text,12,'0'))::uuid,
          format('00000000-0000-0000-0000-%s', lpad((n+10)::text,12,'0'))::uuid, 'Observación de matrícula'
        from generate_series(30,34) as n;
      insert into formation_module_enrollments values
        ('${id(50)}','${id(30)}','${id(10)}','${id(1)}','in_progress','standard',null),
        ('${id(51)}','${id(31)}','${id(10)}','${id(1)}','in_progress','standard',null),
        ('${id(52)}','${id(32)}','${id(10)}','${id(1)}','in_progress','repeat',null),
        ('${id(53)}','${id(33)}','${id(10)}','${id(2)}','in_progress','standard',null),
        ('${id(54)}','${id(34)}','${id(10)}','${id(1)}','completed','historical',18);
      insert into formation_assessment_scores values ('${id(50)}', 17, 'Comentario de otra nota');
      insert into attendance values
        ('${id(21)}','${id(40)}','present','Observación histórica de asistencia'),
        ('${id(22)}','${id(40)}','late',null),
        ('${id(23)}','${id(40)}','justified',null),
        ('${id(24)}','${id(40)}','absent',null),
        ('${id(21)}','${id(41)}','absent',null),
        ('${id(22)}','${id(41)}','absent',null),
        ('${id(23)}','${id(41)}','absent',null),
        ('${id(24)}','${id(41)}','absent',null),
        ('${id(21)}','${id(42)}','present',null);
      grant select on all tables in schema public to authenticated;
    `)
    await db.exec(migration)
    await db.exec('set role authenticated')
    const chosen = { [id(21)]: 'teaching', [id(22)]: 'teaching', [id(23)]: 'teaching', [id(24)]: 'required' }
    const args = [id(1), id(10), '2026-11-01', '2026-11-30', JSON.stringify(chosen)]
    async function preview(parameters = args) {
      const { rows } = await db.query('select preview_module_attendance_grade($1,$2,$3,$4,$5) as result', parameters)
      return rows[0].result
    }
    const save = (result, revision = null, parameters = args) => db.query(
      'select save_module_attendance_grade($1,$2,$3,$4,$5,$6,$7) as snapshot',
      [...parameters, JSON.stringify(result), revision],
    )
    const expected = await preview()
    assert.deepEqual(expected, {
      scale: 20, weight: 30, session_count: 4, rows: [
        { enrollment_id: id(50), credited: 3, missing: 0, grade: 15, contribution: 4.5 },
        { enrollment_id: id(51), credited: 0, missing: 0, grade: 0, contribution: 0 },
        { enrollment_id: id(52), credited: 1, missing: 3, grade: null, contribution: null },
      ],
    })
    const withMissingSheet = [...args.slice(0, 4), JSON.stringify({ ...chosen, [id(25)]: 'required' })]
    assert.ok((await preview(withMissingSheet)).rows.every((row) => row.missing > 0 && row.grade === null))
    const otherCycle = [id(2), ...args.slice(1)]
    assert.deepEqual((await preview(otherCycle)).rows.map((row) => row.enrollment_id), [id(53)])
    await assert.rejects(preview([...args.slice(0, 4), JSON.stringify({ [id(26)]: 'required' })]), /Revisa los cultos/)
    await assert.rejects(preview([...args.slice(0, 4), JSON.stringify({ [id(24)]: 'social' })]), /Revisa los cultos/)
    await assert.rejects(preview([...args.slice(0, 4), JSON.stringify({ 'no-es-un-uuid': 'required' })]), /Revisa los cultos/)
    await assert.rejects(save(expected), /No tienes permiso/)
    await assert.rejects(db.query('delete from formation_module_attendance_grades'), /permission denied/)
    await db.exec("set test.can_write = 'on'")
    const { rows: [{ snapshot: saved }] } = await save(expected)
    assert.deepEqual(saved.result, expected)
    assert.deepEqual(saved.sessions, chosen)
    await assert.rejects(save(expected), /Otra persona/)
    await assert.rejects(save(await preview(withMissingSheet), saved.revision), /Vuelve a generar/)
    const { rows: [{ snapshot: pending }] } = await save(await preview(withMissingSheet), saved.revision, withMissingSheet)
    assert.equal(pending.result.rows[0].grade, null)
    assert.notEqual(pending.revision, saved.revision)

    const { rows: [preserved] } = await db.query(`
      select
        (select notes from class_sessions where id = '${id(21)}') as session_notes,
        (select notes from attendance where session_id = '${id(21)}' and person_id = '${id(40)}') as attendance_notes,
        (select notes from formation_enrollments where id = '${id(30)}') as enrollment_notes,
        (select feedback from formation_assessment_scores where module_enrollment_id = '${id(50)}') as other_feedback,
        (select score from formation_assessment_scores where module_enrollment_id = '${id(50)}') as other_score,
        (select status from formation_module_enrollments where id = '${id(50)}') as enrollment_status,
        (select final_grade from formation_module_enrollments where id = '${id(50)}') as final_grade
    `)
    assert.deepEqual(preserved, {
      session_notes: 'Observación histórica del culto',
      attendance_notes: 'Observación histórica de asistencia',
      enrollment_notes: 'Observación de matrícula',
      other_feedback: 'Comentario de otra nota',
      other_score: '17',
      enrollment_status: 'in_progress',
      final_grade: null,
    })
  } finally {
    await db.close()
  }
})
