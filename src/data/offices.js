export const MAIN_PHONE = '+380 (95) 737-22-61'
export const MAIN_PHONE_RAW = '+380957372261'
export const HOTLINE_PHONE = MAIN_PHONE
export const HOTLINE_RAW = MAIN_PHONE_RAW
export const GENERAL_EMAIL = 'xrofis2@gmail.com'
export const USD_TO_UAH_RATE = 45

export const HR_NAME = 'Світлана'
export const HR_PHONE = '+380 (95) 172-59-04'
export const HR_PHONE_RAW = '+380951725904'
export const HR_TELEGRAM_HANDLE = '@HRkharkovrealter1'
export const HR_TELEGRAM_URL = 'https://t.me/HRkharkovrealter1'

const buildGoogleReviewUrl = (branchName, cid, ftid) => {
  const query = `АН Харків-Ріелтер ${branchName}`.trim().replace(/\s+/g, '+')
  return `https://www.google.com/search?q=${query}&ludocid=${cid}#lrd=${ftid},1`
}

const buildGoogleMapUrl = (cid) => `https://www.google.com/maps?cid=${cid}`

const RAW_OFFICES = [
  {
    id: 'center-1',
    name: 'Центр-1',
    address: 'вулиця Григорія Сковороди, 65, 2-й поверх, офіс № 3',
    shortAddress: 'вул. Григорія Сковороди, 65',
    metro: 'Ярослава Мудрого',
    phones: ['+380 (67) 713-63-63', '+380 (50) 713-63-63'],
    cid: '3701818508880634946',
    ftid: '0x4127a0c2c79f564f:0x335f80521ccbe442',
  },
  {
    id: 'center-2',
    name: 'Центр-2',
    address: 'вулиця Сумська, 80',
    shortAddress: 'вул. Сумська, 80',
    metro: 'Університет',
    phones: ['+380 (95) 737-22-61', '+380 (93) 396-35-10'],
    cid: '12241787246083368996',
    ftid: '0x4127a0de66af253f:0xa9e390a3fab4e824',
  },
  {
    id: 'levada',
    name: 'Левада',
    address: 'Аерокосмічний проспект, 48',
    shortAddress: 'Аерокосмічний просп., 48',
    metro: 'Левада',
    phones: ['+380 (67) 803-52-48', '+380 (50) 505-91-78'],
    cid: '6772043973365454712',
    ftid: '0x4127a08797907619:0x5dfb221d2bc5d778',
  },
  {
    id: 'novi-doma',
    name: 'Нові Будинки',
    address: 'проспект Петра Григоренка, 7',
    shortAddress: 'просп. Петра Григоренка, 7',
    metro: 'Палац Спорту',
    phones: ['+380 (98) 284-33-43', '+380 (95) 775-08-88'],
    cid: '12514620121384079163',
    ftid: '0x41270a4fb908a46d:0xadacdcb1f20dcf3b',
  },
  {
    id: 'odeska',
    name: 'Одеська',
    address: 'Аерокосмічний проспект, 176',
    shortAddress: 'Аерокосмічний просп., 176',
    metro: 'Одеська',
    phones: ['+380 (50) 135-18-16'],
    cid: '4947041543808515934',
    ftid: '0x41270a9632008db3:0x44a76c12d3ce7f5e',
  },
  {
    id: 'oleksiivka',
    name: 'Олексіївка',
    address: 'проспект Людвіга Свободи, 39',
    shortAddress: 'просп. Людвіга Свободи, 39',
    metro: 'Олексіївська',
    phones: ['+380 (99) 924-90-31', '+380 (96) 076-02-99'],
    cid: '7723091097518596991',
    ftid: '0x4127a41b8c5ed819:0x6b2dee6f3b93e37f',
  },
  {
    id: 'pavlove-pole',
    name: 'Павлове Поле',
    address: 'вулиця 23-го Серпня, 38',
    shortAddress: 'вул. 23-го Серпня, 38',
    metro: '23 Серпня',
    phones: ['+380 (50) 949-14-87', '+380 (97) 520-87-50'],
    cid: '10698688225746438268',
    ftid: '0x4127a6b576c30355:0x94796041da45487c',
  },
  {
    id: 'saltivka-2',
    name: 'Салтівка-2',
    address: 'проспект Тракторобудівників, 108',
    shortAddress: 'просп. Тракторобудівників, 108',
    metro: 'Салтівська',
    phones: ['+380 (73) 056-16-70', '+380 (67) 575-51-09'],
    cid: '10822507920915524493',
    ftid: '0x412709f3ac950a27:0x9631459d2d056b8d',
  },
  {
    id: 'saltivka-3',
    name: 'Салтівка-3',
    address: 'вулиця Нескорених, 30',
    shortAddress: 'вул. Нескорених, 30',
    metro: 'Салтівська',
    phones: ['+380 (99) 049-83-91', '+380 (96) 201-02-20'],
    cid: '6390298348555933622',
    ftid: '0x412709d8835a2725:0x58aee67da27117b6',
  },
  {
    id: 'saltivka-4',
    name: 'Салтівка-4',
    address: 'вулиця Амосова, 25',
    shortAddress: 'вул. Амосова, 25',
    metro: 'Академіка Барабашова',
    phones: ['+380 (95) 737-22-61', '+380 (93) 396-35-10'],
    cid: '5431596309410532493',
    ftid: '0x412709872feacc21:0x4b60e810c9bccc8d',
  },
  {
    id: 'saltivka-5',
    name: 'Салтівка-5',
    address: 'вулиця Нескорених, 30 (офіс 2)',
    shortAddress: 'вул. Нескорених, 30',
    metro: 'Салтівська',
    phones: ['+380 (97) 943-07-93', '+380 (95) 816-21-63'],
    cid: '6043517674605469230',
    ftid: '0x412709e08d68d3f7:0x53dee34e1ca75e2e',
  },
  {
    id: 'kholodna-gora',
    name: 'Холодна Гора',
    address: 'вулиця Холодногірська, 3',
    shortAddress: 'вул. Холодногірська, 3',
    metro: 'Холодна Гора',
    phones: ['+380 (99) 933-89-02'],
    cid: '10263938575653069538',
    ftid: '0x4127a1b6fbe26829:0x8e70d5c0fe3ae2e2',
  },
  {
    id: 'khtz',
    name: 'ХТЗ',
    address: 'проспект Олександрівський, 154',
    shortAddress: 'просп. Олександрівський, 154',
    metro: 'Тракторний Завод',
    phones: ['+380 (99) 484-46-69', '+380 (67) 113-11-95'],
    cid: '7614165112470386519',
    ftid: '0x41270b8516e70c1b:0x69aaf2d405f83757',
  },
]

export const OFFICES = RAW_OFFICES.map((office) => ({
  ...office,
  mapUrl: buildGoogleMapUrl(office.cid),
  reviewUrl: buildGoogleReviewUrl(office.name, office.cid, office.ftid),
}))
