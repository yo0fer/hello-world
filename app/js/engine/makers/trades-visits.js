// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// Trades that live by the calendar. Everything here is what anybody could learn from their website.
const S = (id, name, price, weight, intake) => ({ id, name, price, weight, ...(intake ? { intake: true } : {}) });

export const VISITS = {
  dental: {
    industry: 'Dental office', names: ['{last} Family Dental', 'Maple Street Dental', 'Two Rivers Dental', 'Prairie Dental Care', 'Lantern Dental'], prop: 'plant', search: 'a dentist', customers: 'patients', client: 'patient', clients: 'patients', Clients: 'Patients', visit: 'appointment', visits: 'appointments',
    ownerRole: 'Owner and dentist', proRole: 'Dental hygienist', pros: 'hygienists and dentists', room: 'chair', system: 'ChairTime', second: 'claims portal', form: 'health history', formAsks: 'allergies, medicines, last X-rays', missing: 'X-rays from the last dentist', missingFrom: 'the last dentist', extra: 'whitening', gown: 'gloves on',
    services: [S('cleaning', 'Cleaning', 118, 62), S('new', 'New patient exam', 165, 14, true), S('filling', 'Filling', 215, 18), S('crown', 'Crown fitting', 340, 6)], slot: 60, split: 0.3, margin: 0.88, costLine: 'Dental supplies and lab',
    private: /clean|filling|crown|root canal|cavit|gum|denture|implant|extraction|exam|x-?ray|health|treatment/i, privateWhat: 'health details', question: 'Does my insurance pay for this one?', health: true, wait: 'For a new patient it is about two weeks.',
  },
  vet: {
    industry: 'Veterinary clinic', names: ['{last} Animal Clinic', 'Fern Hollow Veterinary', 'Crossroads Animal Clinic', 'Old Orchard Vets', 'Gentle Paws Clinic'], prop: 'dog', search: 'a vet', customers: 'pet owners', client: 'pet owner', clients: 'pet owners', Clients: 'Pet owners', visit: 'appointment', visits: 'appointments',
    ownerRole: 'Owner and vet', proRole: 'Vet', pros: 'vets', room: 'exam room', system: 'BarnBook', second: 'lab website', form: 'pet history', formAsks: 'vaccinations, medicines, what the dog ate', missing: 'vaccination record', missingFrom: 'the last vet', extra: 'flea treatment', gown: 'coat on',
    services: [S('checkup', 'Checkup', 78, 54), S('first', 'First visit', 112, 16, true), S('vaccine', 'Vaccinations', 64, 20), S('dental', 'Dental cleaning', 290, 7), S('skin', 'Skin problem', 96, 9)], slot: 30, split: 0.27, margin: 0.8, costLine: 'Medicines and supplies',
    private: /vaccin|surgery|skin|flea|worm|put to sleep|neuter|spay|dental|checkup|check-up|illness|sick|treatment/i, privateWhat: 'what is wrong with the animal', question: 'Should he skip breakfast before we come?', health: false, wait: 'For a first visit it is about ten days.',
  },
  eyes: {
    industry: 'Eye care', names: ['{last} Eye Care', 'Clear Lake Optometry', 'Hilltop Eye Care', 'Corner Street Optical', 'Bright Day Vision'], prop: 'bench', search: 'an eye doctor', customers: 'patients', client: 'patient', clients: 'patients', Clients: 'Patients', visit: 'appointment', visits: 'appointments',
    ownerRole: 'Owner and optometrist', proRole: 'Optometrist', pros: 'optometrists', room: 'exam room', system: 'OptiDesk', second: 'insurance portal', form: 'eye and health history', formAsks: 'old prescriptions, medicines, screen hours', missing: 'last prescription', missingFrom: 'the last eye doctor', extra: 'sunglasses', gown: 'lights down',
    services: [S('exam', 'Eye exam', 110, 58), S('new', 'First exam', 145, 15, true), S('lenses', 'Contact lens fitting', 128, 17), S('field', 'Glaucoma check', 98, 10)], slot: 40, split: 0.31, margin: 0.9, costLine: 'Lenses and supplies',
    private: /exam|glaucoma|cataract|lens|vision|prescription|retina|diabet|treatment|eye test/i, privateWhat: 'health details', question: 'Can I drive home afterwards?', health: true, wait: 'For a first exam it is about two weeks.',
  },
  massage: {
    industry: 'Massage therapy', names: ['{last} Massage Therapy', 'Quiet Hour Massage', 'Riverbend Bodywork', 'Slow Street Massage', 'Cedar Room Massage'], prop: 'plant', search: 'a massage therapist', customers: 'clients', client: 'client', clients: 'clients', Clients: 'Clients', visit: 'appointment', visits: 'appointments',
    ownerRole: 'Owner and massage therapist', proRole: 'Massage therapist', pros: 'therapists', room: 'room', system: 'CalmBook', second: 'insurance form', form: 'health questionnaire', formAsks: 'injuries, medicines, where it hurts', missing: 'referral letter', missingFrom: 'the doctor', extra: 'gift cards', gown: 'towels warm',
    services: [S('hour', 'One-hour massage', 95, 60), S('first', 'First visit', 110, 15, true), S('long', 'Ninety minutes', 138, 12), S('injury', 'After an injury', 105, 13)], slot: 70, split: 0.44, margin: 0.95, costLine: 'Oils, linen and laundry',
    private: /massage|injur|pain|shoulder|back|body|therapy|pregnan|deep tissue|treatment/i, privateWhat: 'health details', question: 'Can I bring my baby?', health: true, wait: 'For a first visit it is about ten days.',
  },
  counseling: {
    industry: 'Counseling practice', names: ['{last} Counseling', 'Open Door Counseling', 'Northlight Counseling', 'Willow Street Counseling', 'Harbor House Counseling'], prop: 'bench', search: 'a counselor', customers: 'clients', client: 'client', clients: 'clients', Clients: 'Clients', visit: 'session', visits: 'sessions',
    ownerRole: 'Owner and counselor', proRole: 'Counselor', pros: 'counselors', room: 'room', system: 'SessionDesk', second: 'insurance portal', form: 'first-visit questionnaire', formAsks: 'history, medicines, whom to call in an emergency', missing: 'consent form', missingFrom: 'the client', extra: 'the evening group', gown: 'tea on the table',
    services: [S('session', 'Counseling session', 125, 66), S('first', 'First conversation', 150, 14, true), S('couple', 'Couples session', 165, 12), S('family', 'Family session', 160, 8)], slot: 60, split: 0.46, margin: 0.98, costLine: 'Room supplies',
    private: /counsel|therap|couple|famil|anxi|depress|grief|session|mental|treatment|marriage/i, privateWhat: 'the reason for the visit', question: 'Can my husband come along this time?', health: true, wait: 'For a first conversation it is about two weeks.',
  },
  tutoring: {
    industry: 'Tutoring', names: ['{last} Tutoring', 'Pencil & Page Tutoring', 'Second Chapter Tutoring', 'Lamplight Learning', 'Long Division Tutoring'], prop: 'bench', search: 'a tutor', customers: 'families', client: 'family', clients: 'families', Clients: 'Families', visit: 'lesson', visits: 'lessons',
    ownerRole: 'Owner and tutor', proRole: 'Tutor', pros: 'tutors', room: 'table', system: 'ClassKeeper', second: 'progress website', form: 'sign-up form', formAsks: 'school, grade, what is difficult, whom to call', missing: 'latest report card', missingFrom: 'the parents', extra: 'the summer course', gown: 'pencils sharpened',
    services: [S('lesson', 'Lesson', 72, 64), S('first', 'First lesson and test', 95, 14, true), S('exam', 'Exam preparation', 88, 14), S('reading', 'Reading support', 76, 10)], slot: 60, split: 0.42, margin: 0.97, costLine: 'Books and materials', start: 11, end: 20,
    private: /reading|dyslex|exam|grade|behind|support|struggl|test|help with|math|remedial/i, privateWhat: 'why the child comes', question: 'Should she bring her homework?', health: false, wait: 'For a first lesson it is about ten days.',
  },
};
