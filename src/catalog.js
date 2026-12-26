// Every lot has a road entrance, a unique ID and a persistent economic record.
export const block = 64,
  grid = (n) => Math.round(n / block) * block,
  rad = Math.PI / 180
export const clamp = (v, a = 0, b = 100) => Math.min(b, Math.max(a, v))
export const DAY = 1440,
  epoch = Date.UTC(2026, 5, 6)
export const date = (day) => new Date(epoch + day * 86400000)
export const stamp = (d) =>
  date(d).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
export const time = (t) => {
  t = Math.floor(((t % DAY) + DAY) % DAY)
  return (
    ((Math.floor(t / 60) + 11) % 12) + 1 + ':' + String(t % 60).padStart(2, '0') + (t < 720 ? ' AM' : ' PM')
  )
}
export const currency = (v) => (v < 0 ? '−' : '') + '$' + Math.abs(Math.round(v)).toLocaleString('en-US')
export const defaults = {
  population: 500,
  cap: 1200,
  seed: 734,
  ageRate: 1,
  migration: 1,
  birth: 1,
  retire: 65,
  life: 82,
  romance: 1,
  wealth: 1,
  wages: 1,
  costs: 1,
  housing: 1,
  demand: 1,
  employment: 1,
  health: 1,
  accident: 1,
  fire: 1,
  medical: 1,
  mortality: 1,
  storm: 1,
  traffic: 1,
  build: 1,
  weather: 'Auto',
  needs: 1,
  autonomy: true,
  quality: 'Auto',
  animation: 1,
  labels: true,
  volume: 0.45,
  tax: 10,
  family: 1,
}
export const colors = [
  '#c14e30',
  '#325b73',
  '#427458',
  '#d98a36',
  '#825873',
  '#66999a',
  '#615987',
  '#a7474b',
  '#ded6bb',
  '#243d52',
]
export const hair = ['#392820', '#251a16', '#71381e', '#d8a45a', '#151415', '#93624d']
export const skins = ['#f6c59b', '#a96945', '#7f492e', '#e0a272', '#d68b5a', '#553227']
export const skills = [
  'Cooking',
  'Driving',
  'Fitness',
  'Communication',
  'Parenting',
  'Gardening',
  'Construction',
  'Repair',
  'Business',
  'Creativity',
  'Music',
  'Education',
  'Technology',
  'Leadership',
]
export const cars = ['sedan', 'suv', 'hatchback_sports', 'sedan_sports', 'suv_luxury', 'van', 'truck_flat']
export const pretty = (s) =>
  s
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase())
    .replace('Suv', 'SUV')
export const shifts = {
  police: 'Police officer',
  fire: 'Firefighter',
  ambulance: 'Paramedic',
  tow: 'Tow operator',
  utility: 'Utility technician',
}
export const fleet = {
  police: 'police',
  fire: 'firetruck',
  ambulance: 'ambulance',
  tow: 'truck_flat',
  utility: 'delivery',
}
export const serviceName = {
  police: 'Police',
  fire: 'Fire & rescue',
  ambulance: 'Ambulance',
  tow: 'Roadside recovery',
  utility: 'Utilities',
}
export const sites = [
  // ID, x, z (quarter blocks), name, type, family of jobs, skill, base hourly pay, opens
  [
    'hall',
    1,
    -1,
    'Town Hall',
    'civic',
    'Clerk|Council aide|Town planner|Municipal judge|Town manager',
    13,
    21,
    8,
  ],
  [
    'park',
    -1,
    -1,
    'Founders Park',
    'park',
    'Groundskeeper|Stagehand|Sound engineer|Musician|Events producer',
    10,
    17,
    14,
  ],
  ['bar', -1, 1, 'The Copper Fox', 'pub', 'Barback|Bartender|Band manager|Publican', 3, 18, 16],
  ['cafe', 1, 1, 'Juniper Coffee', 'cafe', 'Barista|Baker|Pastry chef|Café manager', 0, 16, 6],
  ['theater', 3, 1, 'Rialto Cinema', 'theater', 'Usher|Projectionist|Theater manager', 9, 15, 15],
  ['diner', -3, 1, 'Maple Diner', 'diner', 'Server|Line cook|Chef|Restaurateur', 0, 16, 12],
  ['store', -1, 3, 'Main St Market', 'retail', 'Grocery clerk|Cashier|Butcher|Store manager', 8, 16, 9],
  [
    'bank',
    1,
    3,
    'Valley Bank',
    'office',
    'Teller|Loan officer|Accountant|Financial analyst|Bank director',
    8,
    19,
    8,
  ],
  ['books', 3, -1, 'Birch Books', 'retail', 'Bookseller|Illustrator|Editor|Publisher', 9, 17, 9],
  ['hotel', 1, -3, 'The Grand Hotel', 'hotel', 'Housekeeper|Porter|Concierge|Hotel manager', 3, 17, 10],
  ['library', 3, -3, 'Public Library', 'civic', 'Page|Archivist|Librarian', 11, 18, 9],
  ['fire', -3, 3, 'Fire Station 1', 'fire', 'Firefighter|Fire inspector|Fire captain', 2, 25, 7],
  ['police', 3, 3, 'Police Station', 'police', 'Police officer|Dispatcher|Detective|Police chief', 13, 25, 7],
  [
    'hospital',
    5,
    -1,
    'Memorial Hospital',
    'hospital',
    'Paramedic|Nurse|Physical therapist|Physician|Surgeon',
    11,
    30,
    7,
  ],
  [
    'clinic',
    5,
    -3,
    'Pine Street Clinic',
    'clinic',
    'Receptionist|Medical assistant|Pharmacist|Family doctor',
    11,
    20,
    8,
  ],
  ['auto', -5, 1, 'Hillside Auto', 'garage', 'Tow operator|Mechanic|Body technician|Shop foreman', 7, 22, 8],
  [
    'utility',
    -5,
    3,
    'Public Works',
    'utility',
    'Utility technician|Sanitation worker|Road engineer|Utilities manager',
    7,
    21,
    6,
  ],
  [
    'build',
    -7,
    3,
    'Timber & Sons',
    'industry',
    'Laborer|Carpenter|Roofer|Electrician|Plumber|HVAC technician|Site supervisor',
    6,
    21,
    7,
  ],
  ['post', 5, 1, 'Post Office', 'civic', 'Mail sorter|Postal carrier|Postmaster', 1, 19, 7],
  [
    'center',
    -5,
    -1,
    'Community Center',
    'civic',
    'Volunteer coordinator|Counselor|Social worker|Program director',
    3,
    17,
    9,
  ],
  ['church', -5, -3, 'White Pine Chapel', 'church', 'Caretaker|Choir director|Minister', 10, 17, 8],
  ['cemetery', -7, -3, 'Oak Hill Cemetery', 'cemetery', 'Gardener|Funeral director', 5, 17, 8],
  ['elementary', -1, -5, 'Willow Elementary', 'school', 'Classroom aide|Teacher|Principal', 11, 22, 8],
  ['middle', 1, -5, 'Creek Middle School', 'school', 'Coach|Math teacher|School counselor', 11, 22, 8],
  ['high', 3, -5, 'Willow High', 'school', 'Athletic trainer|Science teacher|Superintendent', 11, 24, 8],
  ['college', 5, -5, 'Valley College', 'school', 'Lab assistant|Instructor|Professor|Dean', 11, 25, 8],
  [
    'daycare',
    -3,
    -5,
    'Little Pines Daycare',
    'school',
    'Childcare worker|Preschool teacher|Daycare director',
    4,
    17,
    8,
  ],
  [
    'shelter',
    -7,
    -1,
    'Animal Rescue',
    'clinic',
    'Kennel aide|Pet groomer|Veterinary nurse|Veterinarian',
    4,
    17,
    8,
  ],
  ['gas', -5, 5, 'Summit Fuel', 'garage', 'Attendant|Station manager', 7, 17, 7],
  ['dealer', -7, 5, 'Valley Motors', 'garage', 'Detailer|Auto salesperson|Dealer', 8, 18, 9],
  [
    'hardware',
    -7,
    1,
    'Oak Hardware',
    'retail',
    'Stock clerk|Hardware specialist|Purchasing manager',
    6,
    17,
    8,
  ],
  ['warehouse', -9, 3, 'Freight Depot', 'industry', 'Loader|Truck driver|Logistics planner', 1, 20, 6],
  ['factory', -9, 1, 'Pine Mill', 'industry', 'Machinist|Equipment operator|Production manager', 7, 21, 7],
  [
    'office',
    5,
    3,
    'Aspen & Co.',
    'office',
    'Office assistant|IT support specialist|Insurance agent|Software engineer|Attorney|Architect',
    12,
    22,
    9,
  ],
  ['studio', -3, 5, 'Lens & Canvas', 'retail', 'Freelancer|Artist|Photographer|Art director', 9, 18, 10],
  ['agent', 3, 5, 'Main St Realty', 'office', 'Leasing agent|Real estate agent|Broker', 8, 21, 9],
  ['pub', 1, 5, 'Highland Tap', 'pub', 'Host|Brewer|Taproom manager', 3, 18, 16],
  ['gym', 5, 5, 'Pulse Fitness', 'gym', 'Trainer|Nutrition coach|Fitness director', 2, 19, 7],
  ['bowl', -1, 5, 'Lucky Lanes', 'theater', 'Lane attendant|Bowling instructor', 2, 17, 14],
  ['field', -5, -5, 'Falcons Baseball', 'field', 'Umpire|Baseball coach', 2, 18, 14],
  ['stadium', -7, -5, 'Memorial Stadium', 'field', 'Referee|Football coach', 2, 19, 14],
  ['court', -3, -7, 'Basketball Court', 'field'],
  ['pool', -1, -7, 'Outdoor Pool', 'pool', 'Lifeguard|Swim instructor', 2, 18, 8],
  ['play', 1, -7, 'School Playground', 'green'],
  ['golf', 9, -5, 'Hilltop Golf', 'green', 'Caddie|Golf professional', 2, 17, 8],
  ['lake', 9, -1, 'Silver Lake', 'water', 'Fishing guide|Park officer', 5, 18, 7],
  ['camp', 9, -3, 'Lakeside Camp', 'green', 'Camp counselor|Forest ranger', 5, 17, 8],
  ['trail', 9, 1, 'River Trail', 'green'],
  ['farm', -9, -5, 'Clover Farm', 'farm', 'Farmhand|Tractor operator|Farmer|Agronomist', 5, 19, 6],
  ['garden', -9, -3, 'Community Garden', 'green', 'Landscaper|Horticulturist', 5, 18, 7],
  ['plaza', -3, -1, 'Market Square', 'square'],
  ['grove', -1, -3, 'Festival Lawn', 'green'],
  ['fountain', -3, -3, 'Rose Garden', 'green'],
]
export const jobs = []
for (const [id, , , name, kind, roles, skill, pay, start] of sites) {
  if (!roles) continue
  roles
    .split('|')
    .forEach((title, i, arr) =>
      jobs.push({
        title,
        site: id,
        skill,
        pay: pay + [0, 3, 9, 18, 24, 29, 35][i],
        level: i * 12,
        edu: i <= 1 ? 0 : i < 3 ? 1 : 2,
        start: start * 60,
        end: (start + 8) * 60,
        next: arr[i + 1],
      }),
    )
}
export const byTitle = Object.fromEntries(jobs.map((j) => [j.title, j]))
export const syllabus = ['High school', 'Certificate', 'Degree']
export const hobbies = [
  ['Cooking', 'diner', 0],
  ['Live music', 'park', 10],
  ['Hiking', 'trail', 2],
  ['Painting', 'studio', 9],
  ['Basketball', 'court', 2],
  ['Reading', 'library', 11],
  ['Gardening', 'garden', 5],
  ['Fishing', 'lake', 5],
  ['Bowling', 'bowl', 2],
  ['Movies', 'theater', 9],
  ['Coffee', 'cafe', 3],
  ['Swimming', 'pool', 2],
  ['Golf', 'golf', 2],
  ['Camping', 'camp', 5],
  ['Volunteering', 'center', 13],
  ['Baseball', 'field', 2],
  ['Technology', 'college', 12],
  ['Car restoration', 'auto', 7],
]
export const venues = {
  park: 0,
  cafe: 6,
  diner: 16,
  bar: 10,
  pub: 8,
  bowl: 12,
  theater: 14,
  gym: 6,
  store: 26,
  lake: 0,
  golf: 20,
  pool: 5,
  studio: 10,
  clinic: 35,
  hotel: 82,
}
export const monthFest = [
  'Winter fair',
  'Sweethearts dance',
  'Spring parade',
  'Garden festival',
  'Graduation day',
  'Car show',
  'Fourth of July',
  'County fair',
  'School dance',
  'Halloween parade',
  'Harvest supper',
  'Christmas market',
]
export const band = [
  'The Meadowlarks',
  'Northbound',
  'June & the Pines',
  'River Road Trio',
  'The Old Mill Band',
]
export function events(d) {
  const dt = date(d),
    w = dt.getUTCDay(),
    m = dt.getUTCMonth(),
    a = dt.getUTCDate(),
    list = []
  function add(name, site, from, to, detail) {
    list.push({ name, site, from: from * 60, to: to * 60, detail, day: d })
  }
  if (w == 6 || w == 0) add('Farmers’ market', 'plaza', 8, 13, 'Fresh produce from Clover Farm')
  if (w == 5 || w == 6)
    add('Concert in the park', 'park', 17, 21, band[Math.floor(d / 7) % 5] + ' · Open-air stage')
  if (w == 5 || w == 6) add('Live at the Fox', 'bar', 21, 24, 'Acoustic set · Ages 21+')
  if (w == 3) add('Town meeting', 'hall', 18, 20, 'Housing, roads and local services')
  if (w == 2) add('Open mic night', 'pub', 19, 23, 'Local songwriters · Ages 21+')
  if (w == 4) add('Falcons baseball', 'field', 16, 19, 'Willow High vs. Pine Ridge')
  if (w == 0) add('Neighborhood barbecue', 'grove', 13, 17, 'Bring the family')
  if (w == 1) add('Book club', 'library', 16, 18, 'The weekly reading circle')
  if (a == [10, 14, 17, 22, 25, 12, 4, 16, 12, 31, 22, 20][m])
    add(
      monthFest[m],
      [
        'park',
        'center',
        'plaza',
        'garden',
        'high',
        'dealer',
        'park',
        'farm',
        'high',
        'plaza',
        'center',
        'plaza',
      ][m],
      13,
      20,
      'Annual community celebration',
    )
  if (a == 6 && w != 6) add('Charity fundraiser', 'center', 12, 16, 'Support the animal shelter')
  if (w == 6 && a > 20) add('Garage sale', 'plaza', 10, 15, 'Second-hand treasures')
  return list.sort((a, b) => a.from - b.from)
}
