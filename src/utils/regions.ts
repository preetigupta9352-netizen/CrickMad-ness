export interface StateRegion {
  code: string;
  name: string;
}

export interface CountryRegion {
  code: string;
  name: string;
  states: StateRegion[];
}

export const COUNTRIES: CountryRegion[] = [
  {
    code: 'IN',
    name: 'India',
    states: [
      { code: 'UP', name: 'Uttar Pradesh' },
      { code: 'DL', name: 'Delhi' },
      { code: 'MH', name: 'Maharashtra' },
      { code: 'KA', name: 'Karnataka' },
      { code: 'TN', name: 'Tamil Nadu' },
      { code: 'GJ', name: 'Gujarat' },
      { code: 'RJ', name: 'Rajasthan' },
      { code: 'HR', name: 'Haryana' },
      { code: 'PB', name: 'Punjab' },
      { code: 'WB', name: 'West Bengal' },
      { code: 'MP', name: 'Madhya Pradesh' },
      { code: 'BR', name: 'Bihar' },
      { code: 'TS', name: 'Telangana' },
      { code: 'AP', name: 'Andhra Pradesh' },
      { code: 'KL', name: 'Kerala' },
      { code: 'UK', name: 'Uttarakhand' },
      { code: 'JH', name: 'Jharkhand' },
      { code: 'OD', name: 'Odisha' },
      { code: 'CG', name: 'Chhattisgarh' },
      { code: 'AS', name: 'Assam' },
      { code: 'HP', name: 'Himachal Pradesh' },
      { code: 'GA', name: 'Goa' },
      { code: 'JK', name: 'Jammu & Kashmir' },
      { code: 'CH', name: 'Chandigarh' },
      { code: 'LA', name: 'Ladakh' },
      { code: 'TR', name: 'Tripura' },
      { code: 'ML', name: 'Meghalaya' },
      { code: 'MN', name: 'Manipur' },
      { code: 'NL', name: 'Nagaland' },
      { code: 'AR', name: 'Arunachal Pradesh' },
      { code: 'MZ', name: 'Mizoram' },
      { code: 'SK', name: 'Sikkim' },
      { code: 'PY', name: 'Puducherry' },
      { code: 'AN', name: 'Andaman & Nicobar' },
    ],
  },
  {
    code: 'AU',
    name: 'Australia',
    states: [
      { code: 'NSW', name: 'New South Wales' },
      { code: 'VIC', name: 'Victoria' },
      { code: 'QLD', name: 'Queensland' },
      { code: 'WA', name: 'Western Australia' },
      { code: 'SA', name: 'South Australia' },
      { code: 'TAS', name: 'Tasmania' },
      { code: 'ACT', name: 'Australian Capital Territory' },
      { code: 'NT', name: 'Northern Territory' },
    ],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    states: [
      { code: 'ENG', name: 'England' },
      { code: 'SCO', name: 'Scotland' },
      { code: 'WAL', name: 'Wales' },
      { code: 'NIR', name: 'Northern Ireland' },
    ],
  },
  {
    code: 'PK',
    name: 'Pakistan',
    states: [
      { code: 'PB', name: 'Punjab' },
      { code: 'SD', name: 'Sindh' },
      { code: 'KP', name: 'Khyber Pakhtunkhwa' },
      { code: 'BA', name: 'Balochistan' },
      { code: 'IS', name: 'Islamabad' },
    ],
  },
  {
    code: 'ZA',
    name: 'South Africa',
    states: [
      { code: 'GP', name: 'Gauteng' },
      { code: 'WC', name: 'Western Cape' },
      { code: 'KZN', name: 'KwaZulu-Natal' },
      { code: 'EC', name: 'Eastern Cape' },
      { code: 'FS', name: 'Free State' },
    ],
  },
  {
    code: 'NZ',
    name: 'New Zealand',
    states: [
      { code: 'AUK', name: 'Auckland' },
      { code: 'WGN', name: 'Wellington' },
      { code: 'CAN', name: 'Canterbury' },
      { code: 'OTA', name: 'Otago' },
      { code: 'WKO', name: 'Waikato' },
    ],
  },
  {
    code: 'LK',
    name: 'Sri Lanka',
    states: [
      { code: 'WP', name: 'Western' },
      { code: 'CP', name: 'Central' },
      { code: 'SP', name: 'Southern' },
      { code: 'NP', name: 'Northern' },
      { code: 'NW', name: 'North Western' },
    ],
  },
  {
    code: 'BD',
    name: 'Bangladesh',
    states: [
      { code: 'DH', name: 'Dhaka' },
      { code: 'CG', name: 'Chattogram' },
      { code: 'SY', name: 'Sylhet' },
      { code: 'RJ', name: 'Rajshahi' },
      { code: 'KH', name: 'Khulna' },
    ],
  },
  {
    code: 'US',
    name: 'United States',
    states: [
      { code: 'CA', name: 'California' },
      { code: 'TX', name: 'Texas' },
      { code: 'NY', name: 'New York' },
      { code: 'NJ', name: 'New Jersey' },
      { code: 'FL', name: 'Florida' },
      { code: 'IL', name: 'Illinois' },
      { code: 'WA', name: 'Washington' },
      { code: 'GA', name: 'Georgia' },
      { code: 'NC', name: 'North Carolina' },
      { code: 'VA', name: 'Virginia' },
    ],
  },
  {
    code: 'CA',
    name: 'Canada',
    states: [
      { code: 'ON', name: 'Ontario' },
      { code: 'BC', name: 'British Columbia' },
      { code: 'AB', name: 'Alberta' },
      { code: 'QC', name: 'Quebec' },
      { code: 'MB', name: 'Manitoba' },
    ],
  },
  {
    code: 'AE',
    name: 'UAE',
    states: [
      { code: 'DU', name: 'Dubai' },
      { code: 'AZ', name: 'Abu Dhabi' },
      { code: 'SH', name: 'Sharjah' },
      { code: 'AJ', name: 'Ajman' },
    ],
  },
  {
    code: 'WI',
    name: 'West Indies',
    states: [
      { code: 'JM', name: 'Jamaica' },
      { code: 'TT', name: 'Trinidad & Tobago' },
      { code: 'BB', name: 'Barbados' },
      { code: 'GY', name: 'Guyana' },
      { code: 'LC', name: 'Saint Lucia' },
    ],
  },
  {
    code: 'NP',
    name: 'Nepal',
    states: [
      { code: 'BG', name: 'Bagmati' },
      { code: 'GD', name: 'Gandaki' },
      { code: 'LB', name: 'Lumbini' },
      { code: 'KS', name: 'Koshi' },
    ],
  },
  {
    code: 'AF',
    name: 'Afghanistan',
    states: [
      { code: 'KB', name: 'Kabul' },
      { code: 'NG', name: 'Nangarhar' },
      { code: 'KD', name: 'Kandahar' },
      { code: 'HR', name: 'Herat' },
    ],
  },
  {
    code: 'IE',
    name: 'Ireland',
    states: [
      { code: 'LN', name: 'Leinster' },
      { code: 'MN', name: 'Munster' },
      { code: 'UL', name: 'Ulster' },
      { code: 'CN', name: 'Connacht' },
    ],
  },
  {
    code: 'GL',
    name: 'Other / Global',
    states: [{ code: 'INT', name: 'International' }],
  },
];

export interface ReservedFounderNumber {
  key: string;
  countryCode: string;
  stateCode: string;
  jerseyNumber: number;
  ownerLabel: string;
  city: string;
  allowedEmails: string[];
}

/**
 * Official CrickMad-ness Founders' permanent state numbers:
 * - India / Uttar Pradesh (UP) #18 -> Madhav (Meerut) — Captain & Creator/Admin
 * - India / Uttar Pradesh (UP) #5  -> Divyansh (Ghaziabad) — Vice-Captain & Creator/Admin
 * Other states (e.g. MH, DL, KA) can freely claim #18 and #5!
 */
export const RESERVED_FOUNDER_NUMBERS: Record<string, ReservedFounderNumber> = {
  in_up_18: {
    key: 'in_up_18',
    countryCode: 'IN',
    stateCode: 'UP',
    jerseyNumber: 18,
    ownerLabel: 'Madhav (Creator & Admin)',
    city: 'Meerut',
    allowedEmails: [
      'preetigupta9352@gmail.com',
      'madhav-admin-bambrolistan-aura-wwww@gmail.com',
    ],
  },
  in_up_5: {
    key: 'in_up_5',
    countryCode: 'IN',
    stateCode: 'UP',
    jerseyNumber: 5,
    ownerLabel: 'Divyansh (VC & Admin)',
    city: 'Ghaziabad',
    allowedEmails: ['divyanshsm1246@gmail.com'],
  },
};

export function buildStateNumberKey(
  countryCode: string,
  stateCode: string,
  jerseyNumber: number
): string {
  const cc = countryCode.trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 4) || 'in';
  const sc = stateCode.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'up';
  const num = Math.max(1, Math.min(999, Math.floor(jerseyNumber)));
  return `${cc}_${sc}_${num}`;
}

export function formatStateNumberBadge(
  countryCode?: string,
  stateCode?: string,
  jerseyNumber?: number
): string {
  if (!jerseyNumber || jerseyNumber < 1) return '';
  const cc = (countryCode || 'IN').toUpperCase();
  const sc = (stateCode || 'UP').toUpperCase();
  return `${cc}-${sc} #${String(jerseyNumber).padStart(2, '0')}`;
}

export function getCountryByCode(code: string): CountryRegion {
  return (
    COUNTRIES.find((c) => c.code.toUpperCase() === code.toUpperCase()) ?? COUNTRIES[0]
  );
}

export function getStateByCode(countryCode: string, stateCode: string): StateRegion {
  const country = getCountryByCode(countryCode);
  return (
    country.states.find((s) => s.code.toUpperCase() === stateCode.toUpperCase()) ??
    country.states[0]
  );
}

export function canEmailClaimReservedNumber(
  key: string,
  email: string | null | undefined
): { reserved: boolean; allowed: boolean; info?: ReservedFounderNumber } {
  const info = RESERVED_FOUNDER_NUMBERS[key.toLowerCase()];
  if (!info) return { reserved: false, allowed: true };
  const normalized = (email || '').trim().toLowerCase();
  return {
    reserved: true,
    allowed: info.allowedEmails.includes(normalized),
    info,
  };
}
