import type { Person } from './types'

// Datos que se esperan de cada persona para considerar su ficha completa.
// - Todas: foto, fecha de nacimiento y estado civil.
// - Miembros y creyentes: además su historia espiritual (conversión y bautismo en agua).
//   Los visitantes aún no la tienen, así que no se les pide.
// «Experiencia con el Espíritu Santo» no se revisa: «Sin experiencia aún» es una respuesta válida
// y hoy no hay forma de distinguirla de «sin responder».
export function getMissingPersonData(person: Person): string[] {
  const missing: string[] = []
  if (!person.avatar_url) missing.push('foto')
  if (!person.birth_date) missing.push('fecha de nacimiento')
  if (!person.marital_status) missing.push('estado civil')
  if (person.person_type !== 'visitor') {
    if (!person.conversion_date) missing.push('fecha de conversión')
    if (!person.water_baptism_date) missing.push('fecha de bautismo en agua')
  }
  return missing
}
