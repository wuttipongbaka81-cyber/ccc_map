export type CampusZone = 'all' | 'south' | 'center' | 'west' | 'east';

export interface BuildingInfo {
  id: string;
  name: string;
  shortName: string;
  englishName: string;
  zone: Exclude<CampusZone, 'all'>;
  zoneLabel: string;
  accentColor: string;
  description: string;
  highlights: string[];
  labelPosition: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export const OVERVIEW_CAMERA = {
  position: [0, 38, 52] as [number, number, number],
  target: [0, 0, 2] as [number, number, number],
};

export const CAMPUS_BUILDINGS: BuildingInfo[] = [
  {
    id: 'gate',
    name: 'ประตูทางเข้า & ป้ายวิทยาลัย',
    shortName: 'ประตูหน้า & ป้ายวิทยาลัย',
    englishName: 'Main Gate & College Sign',
    zone: 'south',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    accentColor: '#991b1b',
    description:
      'ประตูทางเข้าหลักริมถนนคชสาร พร้อมป้ายชื่อวิทยาลัยเทคโนโลยีพณิชยการเชียงใหม่สีแดงอิฐและตราสัญลักษณ์สีทองอันโดดเด่น',
    highlights: ['ถนนคชสารด้านหน้า', 'ป้ายวิทยาลัย 2 ภาษา', 'ป้อมรปภ. & ศาลาพักคอย'],
    labelPosition: [-2, 6.2, 22.5],
    cameraPosition: [2, 11, 38],
    cameraTarget: [-2, 2.2, 22],
  },
  {
    id: 'flagpole',
    name: 'ลานเสาธงชาติ (หน้าอาคาร ED-TECH)',
    shortName: 'เสาธงชาติ',
    englishName: 'National Flagpole Plaza',
    zone: 'west',
    zoneLabel: 'โซนซ้าย · หน้าอาคาร ED-TECH',
    accentColor: '#2563eb',
    description:
      'ลานเสาธงชาติตั้งอยู่ด้านหน้าอาคาร ED-TECH สำหรับประกอบพิธีเคารพธงชาติและกิจกรรมรวมพลของนักศึกษา',
    highlights: ['แท่นเสาธงหินอ่อน 3 ชั้น', 'ธงชาติไทยโบกสะบัด', 'หน้าอาคาร ED-TECH'],
    labelPosition: [-15.0, 10.6, -4.5],
    cameraPosition: [-6.5, 11.5, 8.5],
    cameraTarget: [-15.5, 4.0, -4.5],
  },
  {
    id: 'main_blue',
    name: 'อาคารจันทร (อาคารเรียนหลัก 3 ชั้น)',
    shortName: 'อาคารเรียนหลัก (หลังคาสีฟ้า)',
    englishName: 'Chandra Main Academic Building',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#1d4ed8',
    description:
      'อาคารเรียนหลัก 3 ชั้น หลังคาสีฟ้าสดใส ทอดยาวทางด้านหลังของวิทยาลัย เป็นศูนย์รวมห้องเรียนทฤษฎีและห้องปฏิบัติการ',
    highlights: ['อาคารเรียน 3 ชั้น', 'ระเบียงทางเดินยาว', 'ห้องเรียนและห้องพักอาจารย์'],
    labelPosition: [-2, 11.2, -18.5],
    cameraPosition: [-2, 18, 4],
    cameraTarget: [-2, 4, -18.5],
  },
  {
    id: 'basketball_dome',
    name: 'โดมสนามบาส & ลานกีฬา',
    shortName: 'สนามบาส (โดมกีฬา)',
    englishName: 'Covered Sports Dome',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentColor: '#0284c7',
    description:
      'สนามบาสเกตบอลและฟุตซอลในร่มพร้อมหลังคาโดมโค้งโครงเหล็กสีฟ้าอ่อน รองรับกิจกรรมกีฬาและนันทนาการทุกฤดูกาล',
    highlights: ['หลังคาโดมโค้งโปร่ง', 'สนามบาสเกตบอล & ฟุตซอล', 'ไฟสปอร์ตไลท์กลางคืน'],
    labelPosition: [-2, 9.8, -2.5],
    cameraPosition: [11, 14, 15],
    cameraTarget: [-2, 2.5, -2.5],
  },
  {
    id: 'admin',
    name: 'อาคารอำนวยการ',
    shortName: 'อาคารอำนวยการ',
    englishName: 'Administration Building',
    zone: 'west',
    zoneLabel: 'โซนซ้าย',
    accentColor: '#d97706',
    description:
      'ศูนย์บริหารงานกลาง งานทะเบียน การเงิน และฝ่ายประชาสัมพันธ์ ต้อนรับผู้ปกครองและผู้มาติดต่อด้วยหลังคาสีเหลืองทองอบอุ่น',
    highlights: ['ห้องอำนวยการ & ทะเบียน', 'บริการนักศึกษา', 'ใกล้ประตูทางเข้าด้านหน้า'],
    labelPosition: [-22.0, 8.8, 11],
    cameraPosition: [-8.5, 12, 24],
    cameraTarget: [-22.0, 3, 11],
  },
  {
    id: 'edtech',
    name: 'อาคาร ED-TECH',
    shortName: 'อาคาร ED-TECH',
    englishName: 'Educational Technology Building',
    zone: 'west',
    zoneLabel: 'โซนซ้าย',
    accentColor: '#ea580c',
    description:
      'อาคารเทคโนโลยีการศึกษาและนวัตกรรมดิจิทัล หลังคาสีส้มอิฐ โดดเด่นด้วยห้องปฏิบัติการคอมพิวเตอร์และสื่อสมัยใหม่',
    highlights: ['ห้องแล็บคอมพิวเตอร์', 'สตูดิโอสื่อดิจิทัล', 'โซลาร์รูฟท็อปประหยัดพลังงาน'],
    labelPosition: [-22.0, 8.8, -4.5],
    cameraPosition: [-7.5, 12, 8],
    cameraTarget: [-22.0, 3, -4.5],
  },
  {
    id: 'somboon',
    name: 'อาคารสมบูรณ์',
    shortName: 'อาคารสมบูรณ์',
    englishName: 'Somboon Building',
    zone: 'east',
    zoneLabel: 'โซนขวา',
    accentColor: '#f59e0b',
    description:
      'อาคารเรียนทางฝั่งขวาใกล้สนามหญ้าหน้าวิทยาลัย หลังคาทรงปั้นหยาสีเหลืองอำพัน มีระเบียงเสาเรียงเป็นระเบียบ',
    highlights: ['ห้องเรียนสายบริหารธุรกิจ', 'ติดสวนหย่อมและเต็นท์ฟ้า', 'ทางเดินเชื่อมต่อลานหน้า'],
    labelPosition: [18.5, 8.6, 12],
    cameraPosition: [6, 12, 25],
    cameraTarget: [18.5, 3, 12],
  },
  {
    id: 'morakot',
    name: 'อาคารมรกต',
    shortName: 'อาคารมรกต',
    englishName: 'Morakot Building',
    zone: 'east',
    zoneLabel: 'โซนขวา',
    accentColor: '#dc2626',
    description:
      'อาคารเรียน 2 ชั้นหลังคาสีแดงสด ตั้งอยู่ถัดจากโดมสนามบาสทางทิศตะวันออก โดดเด่นสะดุดตาในบรรยากาศร่มรื่น',
    highlights: ['หลังคาสีแดงทับทิม', 'ห้องเรียนและห้องปฏิบัติการ', 'เชื่อมต่อไปยังโรงอาหาร'],
    labelPosition: [16.5, 8.6, -4],
    cameraPosition: [4, 12, 9],
    cameraTarget: [16.5, 3, -4],
  },
  {
    id: 'cafeteria',
    name: 'อาคารโรงอาหาร',
    shortName: 'โรงอาหาร',
    englishName: 'College Cafeteria',
    zone: 'east',
    zoneLabel: 'โซนขวา',
    accentColor: '#65a30d',
    description:
      'โรงอาหารโปร่งโล่งสบายหลังคาสีเขียวสดใสทางโซนขวา มีร้านอาหารหลากหลายและโต๊ะนั่งรับประทานอาหารครบครัน',
    highlights: ['หลังคาสีเขียวตอง', 'โถงเปิดโล่งระบายอากาศ', 'ร้านอาหาร & โซนที่นั่ง'],
    labelPosition: [26.8, 8.2, -4],
    cameraPosition: [14, 13, 10],
    cameraTarget: [26.8, 2.5, -4],
  },
];

export const ZONE_FILTERS: { id: CampusZone; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'south', label: 'ด้านหน้า' },
  { id: 'center', label: 'โซนกลาง' },
  { id: 'west', label: 'โซนซ้าย' },
  { id: 'east', label: 'โซนขวา' },
];
