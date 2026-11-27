// Category icons are Material UI icons. The database stores the icon *name* (e.g. "LocalDrink"),
// so any shop can pick from this list and it renders the same on every device.
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded';
import LocalDrinkRounded from '@mui/icons-material/LocalDrinkRounded';
import FastfoodRounded from '@mui/icons-material/FastfoodRounded';
import BakeryDiningRounded from '@mui/icons-material/BakeryDiningRounded';
import EggRounded from '@mui/icons-material/EggRounded';
import SpaRounded from '@mui/icons-material/SpaRounded';
import AcUnitRounded from '@mui/icons-material/AcUnitRounded';
import CleaningServicesRounded from '@mui/icons-material/CleaningServicesRounded';
import SoapRounded from '@mui/icons-material/SoapRounded';
import ElectricalServicesRounded from '@mui/icons-material/ElectricalServicesRounded';
import EditRounded from '@mui/icons-material/EditRounded';
import PetsRounded from '@mui/icons-material/PetsRounded';
import LunchDiningRounded from '@mui/icons-material/LunchDiningRounded';
import RamenDiningRounded from '@mui/icons-material/RamenDiningRounded';
import DinnerDiningRounded from '@mui/icons-material/DinnerDiningRounded';
import IcecreamRounded from '@mui/icons-material/IcecreamRounded';
import LocalCafeRounded from '@mui/icons-material/LocalCafeRounded';
import EmojiFoodBeverageRounded from '@mui/icons-material/EmojiFoodBeverageRounded';
import CakeRounded from '@mui/icons-material/CakeRounded';
import CookieRounded from '@mui/icons-material/CookieRounded';
import MedicationRounded from '@mui/icons-material/MedicationRounded';
import MedicalServicesRounded from '@mui/icons-material/MedicalServicesRounded';
import ScienceRounded from '@mui/icons-material/ScienceRounded';
import ChildFriendlyRounded from '@mui/icons-material/ChildFriendlyRounded';
import HandymanRounded from '@mui/icons-material/HandymanRounded';
import HardwareRounded from '@mui/icons-material/HardwareRounded';
import FormatPaintRounded from '@mui/icons-material/FormatPaintRounded';
import PlumbingRounded from '@mui/icons-material/PlumbingRounded';
import LightbulbRounded from '@mui/icons-material/LightbulbRounded';
import StraightenRounded from '@mui/icons-material/StraightenRounded';
import WomanRounded from '@mui/icons-material/WomanRounded';
import ManRounded from '@mui/icons-material/ManRounded';
import CheckroomRounded from '@mui/icons-material/CheckroomRounded';
import ChildCareRounded from '@mui/icons-material/ChildCareRounded';
import WatchRounded from '@mui/icons-material/WatchRounded';
import SmartphoneRounded from '@mui/icons-material/SmartphoneRounded';
import HeadphonesRounded from '@mui/icons-material/HeadphonesRounded';
import ComputerRounded from '@mui/icons-material/ComputerRounded';
import BuildRounded from '@mui/icons-material/BuildRounded';
import ContentCutRounded from '@mui/icons-material/ContentCutRounded';
import BrushRounded from '@mui/icons-material/BrushRounded';
import FaceRounded from '@mui/icons-material/FaceRounded';
import SetMealRounded from '@mui/icons-material/SetMealRounded';
import KebabDiningRounded from '@mui/icons-material/KebabDiningRounded';
import LocalBarRounded from '@mui/icons-material/LocalBarRounded';
import RiceBowlRounded from '@mui/icons-material/RiceBowlRounded';
import BreakfastDiningRounded from '@mui/icons-material/BreakfastDiningRounded';
import LocalPizzaRounded from '@mui/icons-material/LocalPizzaRounded';
import LocalFloristRounded from '@mui/icons-material/LocalFloristRounded';
import ConfirmationNumberRounded from '@mui/icons-material/ConfirmationNumberRounded';
import RedeemRounded from '@mui/icons-material/RedeemRounded';
import ToysRounded from '@mui/icons-material/ToysRounded';
import SportsBasketballRounded from '@mui/icons-material/SportsBasketballRounded';
import DiamondRounded from '@mui/icons-material/DiamondRounded';
import ChairRounded from '@mui/icons-material/ChairRounded';
import TakeoutDiningRounded from '@mui/icons-material/TakeoutDiningRounded';
import CategoryRounded from '@mui/icons-material/CategoryRounded';

export const CATEGORY_ICONS = {
  Inventory2: Inventory2Rounded, Category: CategoryRounded,
  // food & drink
  LocalDrink: LocalDrinkRounded, LocalCafe: LocalCafeRounded, EmojiFoodBeverage: EmojiFoodBeverageRounded, LocalBar: LocalBarRounded,
  Fastfood: FastfoodRounded, LunchDining: LunchDiningRounded, KebabDining: KebabDiningRounded, RamenDining: RamenDiningRounded,
  RiceBowl: RiceBowlRounded, DinnerDining: DinnerDiningRounded, LocalPizza: LocalPizzaRounded, SetMeal: SetMealRounded,
  BreakfastDining: BreakfastDiningRounded, BakeryDining: BakeryDiningRounded, Cake: CakeRounded, Cookie: CookieRounded,
  Icecream: IcecreamRounded, Egg: EggRounded, Spa: SpaRounded, AcUnit: AcUnitRounded, TakeoutDining: TakeoutDiningRounded,
  // home & health
  CleaningServices: CleaningServicesRounded, Soap: SoapRounded, Medication: MedicationRounded, MedicalServices: MedicalServicesRounded,
  Science: ScienceRounded, ChildFriendly: ChildFriendlyRounded, Pets: PetsRounded, LocalFlorist: LocalFloristRounded,
  // hardware & tech
  Handyman: HandymanRounded, Hardware: HardwareRounded, Build: BuildRounded, FormatPaint: FormatPaintRounded, Plumbing: PlumbingRounded,
  Lightbulb: LightbulbRounded, Straighten: StraightenRounded, ElectricalServices: ElectricalServicesRounded,
  Smartphone: SmartphoneRounded, Headphones: HeadphonesRounded, Computer: ComputerRounded,
  // fashion, gifts & services
  Woman: WomanRounded, Man: ManRounded, ChildCare: ChildCareRounded, Checkroom: CheckroomRounded, Watch: WatchRounded, Diamond: DiamondRounded,
  ContentCut: ContentCutRounded, Brush: BrushRounded, Face: FaceRounded, Redeem: RedeemRounded, Toys: ToysRounded,
  SportsBasketball: SportsBasketballRounded, Chair: ChairRounded, Edit: EditRounded, ConfirmationNumber: ConfirmationNumberRounded,
};

export const ICON_NAMES = Object.keys(CATEGORY_ICONS);

/** <CategoryIcon name="LocalDrink" /> – falls back to a box for unknown names. */
export function CategoryIcon({ name, ...props }) {
  const Icon = CATEGORY_ICONS[name] || Inventory2Rounded;
  return <Icon {...props} />;
}
