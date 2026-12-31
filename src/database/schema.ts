const timestamps = `
  createdAt TEXT NOT NULL DEFAULT (
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  ),
  updatedAt TEXT NOT NULL DEFAULT (
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  )
`;

export const schemaV1 = `

  CREATE TABLE birds (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    species TEXT NOT NULL,
    scientificName TEXT NOT NULL,

    sex TEXT NOT NULL
      CHECK(sex IN ('male', 'female', 'unknown')),

    hatchDate TEXT,
    ringNumber TEXT,
    microchipNumber TEXT,
    photoUri TEXT,
    notes TEXT,

    isActive INTEGER NOT NULL DEFAULT 1
      CHECK(isActive IN (0, 1)),

    ${timestamps}
  );

  CREATE TABLE flyingWeights (
    id INTEGER PRIMARY KEY,

    birdId INTEGER NOT NULL
      REFERENCES birds(id),

    weight REAL NOT NULL CHECK(weight > 0),
    startDate TEXT NOT NULL,
    endDate TEXT CHECK(endDate >= startDate),
    notes TEXT,

    ${timestamps}
  );

  CREATE UNIQUE INDEX currentWeight
    ON flyingWeights(birdId)
    WHERE endDate IS NULL;

  CREATE TABLE dewormingRecords (
    id INTEGER PRIMARY KEY,

    birdId INTEGER NOT NULL
      REFERENCES birds(id),

    date TEXT NOT NULL,
    productName TEXT NOT NULL,
    dosage TEXT,
    nextTreatmentDate TEXT,
    notes TEXT,

    ${timestamps}
  );

  CREATE TABLE dailyLogs (
    id INTEGER PRIMARY KEY,

    birdId INTEGER NOT NULL
      REFERENCES birds(id),

    date TEXT NOT NULL,
    behaviour TEXT,
    responsiveness TEXT,
    comments TEXT,

    hunted INTEGER CHECK(hunted IN (0, 1)),

    ${timestamps},

    UNIQUE(birdId, date)
  );

  CREATE TABLE weighings (
    id INTEGER PRIMARY KEY,

    dailyLogId INTEGER NOT NULL
      REFERENCES dailyLogs(id),

    time TEXT NOT NULL,
    weight REAL NOT NULL CHECK(weight > 0),
    notes TEXT,

    ${timestamps}
  );

  CREATE INDEX weighingLog
    ON weighings(dailyLogId, time);

  CREATE TABLE foodTypes (
    id INTEGER PRIMARY KEY,

    name TEXT NOT NULL COLLATE NOCASE UNIQUE,

    defaultUnit TEXT NOT NULL
      CHECK(defaultUnit IN ('grams', 'pieces')),

    isActive INTEGER NOT NULL DEFAULT 1
      CHECK(isActive IN (0, 1)),

    ${timestamps}
  );

  CREATE TABLE quarrySpecies (
    id INTEGER PRIMARY KEY,

    name TEXT NOT NULL COLLATE NOCASE UNIQUE,

    isActive INTEGER NOT NULL DEFAULT 1
      CHECK(isActive IN (0, 1)),

    ${timestamps}
  );

  CREATE TABLE huntingRecords (
    id INTEGER PRIMARY KEY,

    dailyLogId INTEGER NOT NULL UNIQUE
      REFERENCES dailyLogs(id),

    attempts INTEGER CHECK(attempts >= 0),
    notes TEXT,

    ${timestamps}
  );

  CREATE TABLE catches (
    id INTEGER PRIMARY KEY,

    quarrySpeciesId INTEGER NOT NULL
      REFERENCES quarrySpecies(id),

    quantity INTEGER NOT NULL CHECK(quantity > 0),
    notes TEXT,

    ${timestamps}
  );

  CREATE TABLE catchParticipants (
    catchId INTEGER NOT NULL
      REFERENCES catches(id),

    huntingRecordId INTEGER NOT NULL
      REFERENCES huntingRecords(id),

    PRIMARY KEY(catchId, huntingRecordId)
  );

  CREATE TABLE feedings (
    id INTEGER PRIMARY KEY,

    dailyLogId INTEGER NOT NULL
      REFERENCES dailyLogs(id),

    foodTypeId INTEGER
      REFERENCES foodTypes(id),

    catchId INTEGER
      REFERENCES catches(id),

    source TEXT NOT NULL,

    amount REAL NOT NULL CHECK(amount > 0),

    unit TEXT NOT NULL
      CHECK(unit IN ('grams', 'pieces')),

    weightInGrams REAL CHECK(weightInGrams > 0),

    time TEXT,
    notes TEXT,

    ${timestamps},

    CHECK(
      (
        source = 'provided'
        AND foodTypeId IS NOT NULL
        AND catchId IS NULL
      )
      OR
      (
        source = 'caught'
        AND catchId IS NOT NULL
        AND foodTypeId IS NULL
      )
    )
  );

  CREATE INDEX feedingLog
    ON feedings(dailyLogId);

`;
