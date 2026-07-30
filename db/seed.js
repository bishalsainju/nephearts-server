import bcrypt from 'bcryptjs'
import { v4 as uuid } from 'uuid'
import { initDb, dbFirst, dbRun } from './database.js'

const DEMO = [
  {
    email: 'sabina@demo.com', password: 'demo1234',
    name: 'Sabina Gurung', age: 26, gender: 'Woman', intent: 'dating',
    city: 'Toronto, Canada',
    bio: 'Grew up in Pokhara, moved to Toronto for grad school. Love hiking, momos, and late-night philosophy debates.',
    interests: ['Hiking & Trekking', 'Yoga & Meditation', 'Nepali Cuisine'],
    is_verified: 1, avatar_seed: '25',
  },
  {
    email: 'anish@demo.com', password: 'demo1234',
    name: 'Anish Thapa', age: 29, gender: 'Man', intent: 'dating',
    city: 'Sydney, Australia',
    bio: 'Software engineer by day, trekker by weekend. Miss Kathmandu momos every single day.',
    interests: ['Tech & Science', 'Hiking & Trekking', 'Movies'],
    is_verified: 1, avatar_seed: '200',
  },
  {
    email: 'kripa@demo.com', password: 'demo1234',
    name: 'Kripa Rai', age: 27, gender: 'Woman', intent: 'friendship',
    city: 'London, UK',
    bio: 'NHS nurse, bookworm, coffee addict. Looking for good conversation and genuine connection.',
    interests: ['Reading', 'Cooking', 'Spirituality'],
    is_verified: 1, avatar_seed: '320',
  },
  {
    email: 'rohan@demo.com', password: 'demo1234',
    name: 'Rohan Basnet', age: 31, gender: 'Man', intent: 'marriage',
    city: 'Dallas, USA',
    bio: 'Civil engineer, amateur chef, weekend badminton player. Settled in Dallas, looking for something real.',
    interests: ['Sports', 'Cooking', 'Festivals & Culture'],
    is_verified: 1, avatar_seed: '150',
  },
  {
    email: 'nisha@demo.com', password: 'demo1234',
    name: 'Nisha Shrestha', age: 24, gender: 'Woman', intent: 'friendship',
    city: 'Vancouver, Canada',
    bio: 'UX designer, plant mum, obsessed with Nepali folk music. Always down for a good chai.',
    interests: ['Art & Crafts', 'Photography', 'Traditional Music'],
    is_verified: 0, avatar_seed: '60',
  },
  {
    email: 'bishal@demo.com', password: 'demo1234',
    name: 'Bishal Karki', age: 33, gender: 'Man', intent: 'marriage',
    city: 'Doha, Qatar',
    bio: 'Petroleum engineer in Doha, originally from Chitwan. Big foodie, bigger traveller.',
    interests: ['Travel', 'Nepali Cuisine', 'Fitness'],
    is_verified: 1, avatar_seed: '270',
  },
]

const M_FIRST = [
  'Aarav','Aayush','Aditya','Amrit','Anish','Arjun','Ashish','Bibek','Bikash','Bishal',
  'Darshan','Deepak','Dinesh','Dipesh','Gaurav','Hemant','Ishaan','Kamal','Karan','Krishna',
  'Kushal','Mahesh','Manish','Milan','Nabin','Niraj','Pawan','Prabesh','Pratik','Rajan',
  'Rakesh','Rohan','Rohit','Sagar','Sanjay','Santosh','Saurav','Shiva','Siddharth','Sijan',
  'Suman','Suraj','Ujwal','Vikash','Yubraj','Pradeep','Ramesh','Prem','Saroj','Hari',
]

const F_FIRST = [
  'Alisha','Amrita','Anisha','Anu','Archana','Astha','Bina','Bipasha','Chandani','Deepa',
  'Diksha','Elina','Garima','Isha','Jyoti','Karuna','Kavya','Kritika','Laxmi','Manisha',
  'Maya','Meena','Menuka','Nisha','Nitu','Poonam','Pooja','Priya','Priyanka','Rita',
  'Rojina','Sagun','Sarita','Smriti','Sneha','Srijana','Sunita','Sushmita','Sweta','Trishna',
  'Parbati','Renuka','Radha','Gita','Lata','Aashika','Uma','Barsha','Sushma','Kamala',
]

const LAST = [
  'Adhikari','Aryal','Basnet','Bhattarai','Bista','Chaudhary','Chhetri','Dahal','Devkota',
  'Gautam','Ghimire','Gurung','Gyawali','Jha','Khadka','Koirala','Lamichhane','Lama',
  'Magar','Maharjan','Neupane','Oli','Pande','Pokharel','Pradhan','Pun','Rai','Regmi',
  'Rijal','Sapkota','Sharma','Shrestha','Subedi','Tamang','Thapa','Tiwari','Upadhyay','Wagle','Karki','KC',
]

const CITY_DATA = [
  { city: 'Dallas',       state: 'Texas',              country: 'USA'          },
  { city: 'New York',     state: 'New York',            country: 'USA'          },
  { city: 'Bay Area',     state: 'California',          country: 'USA'          },
  { city: 'Houston',      state: 'Texas',               country: 'USA'          },
  { city: 'Chicago',      state: 'Illinois',            country: 'USA'          },
  { city: 'Los Angeles',  state: 'California',          country: 'USA'          },
  { city: 'Seattle',      state: 'Washington',          country: 'USA'          },
  { city: 'Washington DC',state: 'DC',                  country: 'USA'          },
  { city: 'Boston',       state: 'Massachusetts',       country: 'USA'          },
  { city: 'Atlanta',      state: 'Georgia',             country: 'USA'          },
  { city: 'Denver',       state: 'Colorado',            country: 'USA'          },
  { city: 'Minneapolis',  state: 'Minnesota',           country: 'USA'          },
  { city: 'Phoenix',      state: 'Arizona',             country: 'USA'          },
  { city: 'Toronto',      state: 'Ontario',             country: 'Canada'       },
  { city: 'Vancouver',    state: 'British Columbia',    country: 'Canada'       },
  { city: 'Calgary',      state: 'Alberta',             country: 'Canada'       },
  { city: 'Edmonton',     state: 'Alberta',             country: 'Canada'       },
  { city: 'Sydney',       state: 'New South Wales',     country: 'Australia'    },
  { city: 'Melbourne',    state: 'Victoria',            country: 'Australia'    },
  { city: 'Brisbane',     state: 'Queensland',          country: 'Australia'    },
  { city: 'Perth',        state: 'Western Australia',   country: 'Australia'    },
  { city: 'London',       state: 'England',             country: 'UK'           },
  { city: 'Manchester',   state: 'England',             country: 'UK'           },
  { city: 'Birmingham',   state: 'England',             country: 'UK'           },
  { city: 'Leeds',        state: 'England',             country: 'UK'           },
  { city: 'Doha',         state: null,                  country: 'Qatar'        },
  { city: 'Dubai',        state: null,                  country: 'UAE'          },
  { city: 'Abu Dhabi',    state: null,                  country: 'UAE'          },
  { city: 'Riyadh',       state: null,                  country: 'Saudi Arabia' },
  { city: 'Kuala Lumpur', state: null,                  country: 'Malaysia'     },
  { city: 'Singapore',    state: null,                  country: 'Singapore'    },
  { city: 'Tokyo',        state: null,                  country: 'Japan'        },
  { city: 'Seoul',        state: null,                  country: 'South Korea'  },
  { city: 'Oslo',         state: null,                  country: 'Norway'       },
  { city: 'Frankfurt',    state: null,                  country: 'Germany'      },
  { city: 'Dublin',       state: null,                  country: 'Ireland'      },
]

const ORIGINS = [
  'Kathmandu','Pokhara','Chitwan','Dharan','Biratnagar','Butwal','Lalitpur',
  'Bhaktapur','Hetauda','Janakpur','Birgunj','Palpa','Gorkha','Mustang',
  'Solukhumbu','Dang','Surkhet','Dhangadhi','Nepalgunj','Bandipur',
]

const INTENTS   = ['dating','dating','friendship','marriage','dating','friendship','marriage']

const OCCUPATIONS = [
  'Software Engineer','Nurse','Doctor','Accountant','Teacher','Civil Engineer','Pharmacist',
  'Graphic Designer','Marketing Manager','Financial Analyst','Data Scientist','Lawyer',
  'Architect','Entrepreneur','Research Scientist','Physical Therapist','Journalist',
  'Event Planner','Social Worker','Flight Attendant','Dentist','MBA Student','PhD Student',
  'IT Consultant','Banker','Petroleum Engineer','UX Designer','Pediatrician',
  'Business Analyst','Project Manager',
]

const EDUCATIONS = [
  "Bachelor's Degree","Master's Degree","PhD / Doctorate","MBBS / MD","High School",
  "Associate Degree","Trade / Vocational","Some College","MBA","JD / Law Degree",
]

const DRINKING = ['Never','Socially','Regularly','Prefer not to say']
const SMOKING  = ['Never','Occasionally','Regularly','Prefer not to say']
const DIETS    = ['No preference','Vegetarian','Vegan','Non-vegetarian','Jain vegetarian']

const COMMUNITIES = [
  'Brahmin','Chhetri','Newar','Gurung','Tamang','Magar','Rai','Limbu','Sherpa',
  'Tharu','Madhesi','Yadav','Teli','Dalit','Other','Prefer not to say', null, null,
]

const RELIGIONS = [
  'Hindu','Buddhist','Christian','Muslim','Kirat','Jain','Non-religious','Prefer not to say',
]

const LANG_POOLS = [
  ['Nepali','English'],
  ['Nepali','English','Hindi'],
  ['Nepali','English','Maithili'],
  ['Nepali','English','Newari'],
  ['Nepali','Hindi','English'],
  ['Nepali','English','Gurung'],
  ['Nepali','English','Tamang'],
  ['Nepali','Maithili'],
  ['Nepali','English','Bhojpuri'],
  ['Nepali','English','Rai/Kirati'],
  ['Nepali','English','Limbu'],
  ['English','Hindi'],
]

const HEIGHTS_LIST = [
  "Under 5'0\"","5'0\"","5'1\"","5'2\"","5'3\"","5'4\"","5'5\"","5'6\"","5'7\"","5'8\"",
  "5'9\"","5'10\"","5'11\"","6'0\"","Over 6'0\"",
]

const INTERESTED_IN_OPTS = ['Men','Women','Everyone','Everyone','Everyone']
const SHOW_ME_OPTS       = ['Men','Women','Everyone','Everyone']

const INTERESTS = [
  'Hiking & Trekking','Yoga & Meditation','Nepali Cuisine','Traditional Music',
  'Photography','Travel','Fitness','Reading','Movies','Gaming',
  'Cooking','Art & Crafts','Dancing','Sports','Festivals & Culture',
  'Volunteering','Entrepreneurship','Tech & Science','Fashion',
  'Spirituality','Pets','Gardening','Writing','Podcasts','Poetry',
]

const M_BIOS = [
  (c,o) => `Software engineer based in ${c}, originally from ${o}. Weekend hiker, momo enthusiast, and genuinely terrible at singing — but I try anyway.`,
  (c,o) => `From ${o}, now settled in ${c}. Working in finance but my real passion is cooking dal bhat better than my ama ever did.`,
  (c,o) => `Doctor by day, amateur photographer by night. Moved from ${o} to ${c} five years ago. Miss the mountains constantly.`,
  (c,o) => `Civil engineer in ${c}, originally from ${o}. Talk to me about trekking routes, Nepali history, or the best momo spots — I'm your person.`,
  (c,o) => `MBA grad living in ${c}. Love football, good coffee, and honest conversations. Looking for someone real, not just someone available.`,
  (c,o) => `From ${o}, now an accountant in ${c}. Was going to be a chef. Still cook better than most accountants I know.`,
  (c,o) => `Nurse in ${c}, originally from ${o}. My days off split between hiking and binge-watching Nepali serials. Equal parts chaos and calm.`,
  (c,o) => `PhD student in ${c} studying environmental science. I talk too much about glaciers. You've been warned.`,
  (c,o) => `Entrepreneur with three half-finished business ideas and one very loyal dog. Based in ${c}, originally from ${o}.`,
  (c,o) => `Petroleum engineer in ${c}. Big traveller, bigger foodie. From ${o} — the mountains are always calling me back.`,
  (c,o) => `Graphic designer in ${c}. Grew up in ${o}. Sketching portraits, exploring local food scenes, desperately looking for a good Nepali restaurant nearby.`,
  (c,o) => `Physical therapist in ${c}. Work hard, play hard. Make a mean sel roti on Sunday mornings — recipe straight from my bajei in ${o}.`,
  (c,o) => `Grew up in ${o}, calling ${c} home now. Passionate about community, music, and the perfect cup of chiya.`,
  (c,o) => `IT consultant in ${c}. Running marathons on weekends and failing to learn the madal. But I keep trying.`,
  (c,o) => `Banker in ${c} with a secret obsession: growing mustard greens on my apartment balcony. Ask me how it's going (not well).`,
  (c,o) => `Teacher in ${c}. From ${o}. Firm believer that good food and honest people fix almost everything.`,
  (c,o) => `Architect in ${c} by day, planning mountain trips by night. ${o} boy at heart.`,
  (c,o) => `Marketing manager in ${c}. I speak Nepali, English, and the language of good food. From ${o}, living my best diaspora life.`,
  (c,o) => `Research scientist in ${c}. Grew up in ${o}. Lab coat Monday–Friday, trail boots on weekends.`,
  (c,o) => `Financial analyst in ${c}. From ${o}. Love cricket debates, Sunday morning chiya, and conversations that go somewhere.`,
]

const F_BIOS = [
  (c,o) => `Grew up in ${o}, moved to ${c} for grad school. Love hiking, momos, and late-night philosophy debates.`,
  (c,o) => `Nurse in ${c}. Bookworm, coffee addict, originally from ${o}. Looking for good conversation and genuine connection.`,
  (c,o) => `UX designer in ${c}. Plant mum, obsessed with Nepali folk music. From ${o}. Always down for a good chai.`,
  (c,o) => `Originally from ${o}, living my best life in ${c} now. Foodie, traveller, occasional overthinker.`,
  (c,o) => `Pharmacist in ${c}. Quiet on the outside, loud on the inside. Love cooking, reading, and sunset walks.`,
  (c,o) => `Accountant by profession, dancer at heart. Living in ${c}, trying to keep my culture alive far from ${o}.`,
  (c,o) => `${o} girl navigating life in ${c}. PhD in biochemistry, zero talent in cooking dal bhat (actively working on it).`,
  (c,o) => `Teacher in ${c}, from ${o}. Firm believer that good food and honest people fix almost everything. Especially momos.`,
  (c,o) => `Architect in ${c}. Grew up in ${o}. Sketching buildings by day, sketching travel plans by night. Mountains are always home.`,
  (c,o) => `Marketing manager in ${c}. I speak three languages and can argue about cricket for hours. From ${o} originally.`,
  (c,o) => `From ${o}, settled in ${c} after my masters. I run, I hike, I overthink. Usually in that order.`,
  (c,o) => `Journalist in ${c}. Grew up in ${o}. I ask too many questions — professionally and personally. No apologies.`,
  (c,o) => `Pediatrician in ${c}. Weekend farmers markets and trying to recreate ama's gundruk soup from ${o}. Occasionally succeeding.`,
  (c,o) => `Software developer in ${c}. Introvert who loves meeting new people at the right pace. From ${o}. Bookclub is my happy place.`,
  (c,o) => `Event planner in ${c}, culture keeper from ${o}. Also an unofficial momo quality inspector.`,
  (c,o) => `Data scientist in ${c}. From ${o} originally. Passionate about stories — in data and in life.`,
  (c,o) => `Lawyer in ${c}. From ${o}. High standards professionally, extremely low standards for desserts. Especially sel roti.`,
  (c,o) => `Social worker in ${c}. Grew up in ${o}. Big believer in community and the power of a shared meal.`,
  (c,o) => `Flight attendant based in ${c}, from ${o}. The world is my backyard and I'm never fully unpacked.`,
  (c,o) => `Dentist in ${c}, originally from ${o}. Lover of good food (ironic, I know), hiking, and extremely bad puns.`,
]

function gen(i) {
  const female   = i % 2 === 0
  const fn       = female ? F_FIRST[i % F_FIRST.length] : M_FIRST[i % M_FIRST.length]
  const ln       = LAST[(i * 3) % LAST.length]
  const cityData = CITY_DATA[i % CITY_DATA.length]
  const origin   = ORIGINS[(i * 7) % ORIGINS.length]
  const location = `${cityData.city}, ${cityData.country}`
  const bios     = female ? F_BIOS : M_BIOS
  const bio      = bios[i % bios.length](location, origin)
  const age      = 18 + (i % 22)
  const intent   = INTENTS[i % INTENTS.length]
  const numInt   = 2 + (i % 4)
  const interests = Array.from({ length: numInt }, (_, k) => INTERESTS[(i + k * 7) % INTERESTS.length])
  const isVerified  = i % 3 !== 0 ? 1 : 0
  const avatarSeed  = ((i * 37 + 15) % 360).toString()
  const hometown    = ORIGINS[(i * 11) % ORIGINS.length]
  const occupation  = OCCUPATIONS[i % OCCUPATIONS.length]
  const education   = EDUCATIONS[i % EDUCATIONS.length]
  const drinking    = DRINKING[i % DRINKING.length]
  const smoking     = SMOKING[(i * 3) % SMOKING.length]
  const diet        = DIETS[i % DIETS.length]
  const community   = COMMUNITIES[(i * 5) % COMMUNITIES.length]
  const religion    = RELIGIONS[(i * 3) % RELIGIONS.length]
  const languages   = LANG_POOLS[(i * 7) % LANG_POOLS.length]
  const height      = HEIGHTS_LIST[(i * 13) % HEIGHTS_LIST.length]
  const interestedIn = INTERESTED_IN_OPTS[i % INTERESTED_IN_OPTS.length]
  const showMe      = SHOW_ME_OPTS[i % SHOW_ME_OPTS.length]
  const prefAgeMin  = 18 + (i % 10)
  const prefAgeMax  = prefAgeMin + 5 + (i % 10)
  return {
    email: `user${i}@gen.com`,
    password: 'gen1234',
    name: `${fn} ${ln}`,
    age,
    gender:           female ? 'Woman' : 'Man',
    intent,
    city:             cityData.city,
    state:            cityData.state,
    country:          cityData.country,
    hometown,
    bio,
    interests,
    is_verified:      isVerified,
    avatar_seed:      avatarSeed,
    occupation,
    education,
    drinking,
    smoking,
    diet,
    community,
    religion,
    languages,
    height,
    interested_in:    interestedIn,
    show_me:          showMe,
    preferred_age_min: prefAgeMin,
    preferred_age_max: prefAgeMax,
  }
}

async function seed() {
  await initDb()
  console.log('Seeding profiles…')

  const generated = Array.from({ length: 300 }, (_, i) => gen(i))
  const all = [...DEMO, ...generated]

  let added = 0
  let skipped = 0
  for (const u of all) {
    const existing = await dbFirst('SELECT id FROM users WHERE email = ?', [u.email])
    if (existing) {
      // Backfill new fields for pre-existing generated profiles
      if (u.occupation !== undefined) {
        await dbRun(
          `UPDATE profiles SET
            state      = COALESCE(state, ?),
            country    = COALESCE(country, ?),
            occupation = COALESCE(occupation, ?),
            education  = COALESCE(education, ?),
            drinking   = COALESCE(drinking, ?),
            smoking    = COALESCE(smoking, ?),
            diet       = COALESCE(diet, ?),
            community  = COALESCE(community, ?),
            religion   = COALESCE(religion, ?),
            languages  = COALESCE(languages, ?),
            height     = COALESCE(height, ?),
            interested_in     = COALESCE(interested_in, ?),
            show_me           = COALESCE(show_me, ?),
            preferred_age_min = COALESCE(preferred_age_min, ?),
            preferred_age_max = COALESCE(preferred_age_max, ?)
          WHERE user_id = (SELECT id FROM users WHERE email = ?)`,
          [
            u.state || null, u.country || null,
            u.occupation, u.education, u.drinking, u.smoking, u.diet,
            u.community || null, u.religion,
            JSON.stringify(u.languages), u.height,
            u.interested_in, u.show_me,
            u.preferred_age_min, u.preferred_age_max,
            u.email,
          ]
        )
      }
      skipped++
      continue
    }

    const hash = await bcrypt.hash(u.password, 10)
    const id   = uuid()

    await dbRun('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [id, u.email, hash])
    await dbRun(
      `INSERT INTO profiles (
        user_id, name, age, gender, intent, city, state, country, hometown,
        bio, interests, is_verified, avatar_seed,
        occupation, education, drinking, smoking, diet, community, religion,
        languages, height, interested_in, show_me, preferred_age_min, preferred_age_max
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, u.name, u.age, u.gender, u.intent,
        u.city, u.state || null, u.country || null, u.hometown || null,
        u.bio, JSON.stringify(u.interests), u.is_verified, u.avatar_seed,
        u.occupation || null, u.education || null,
        u.drinking || null, u.smoking || null, u.diet || null,
        u.community || null, u.religion || null,
        u.languages ? JSON.stringify(u.languages) : null,
        u.height || null, u.interested_in || null, u.show_me || null,
        u.preferred_age_min || null, u.preferred_age_max || null,
      ]
    )
    added++
    console.log(`  added ${u.email}`)
  }
  console.log(`Done. Added ${added}, backfilled/skipped ${skipped}.`)
  process.exit(0)
}

seed().catch(err => { console.error(err); process.exit(1) })
