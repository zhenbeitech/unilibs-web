import { forwardRef } from 'react';
import type { LucideIcon, LucideProps } from 'lucide-react';
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Ban,
  Bell,
  BellRing,
  BookOpen,
  Bot,
  Boxes,
  Bug,
  Building2,
  Calendar,
  CalendarClock,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleMinus,
  CirclePause,
  CirclePlay,
  CircleQuestionMark,
  CircleX,
  ClipboardList,
  Clock,
  ContactRound,
  Copy,
  CornerDownLeft,
  Cpu,
  Database,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  FileClock,
  FileOutput,
  FileSearch,
  FileText,
  Fingerprint,
  FlaskConical,
  Folder,
  Funnel,
  Globe,
  Grid2X2Plus,
  Hammer,
  HardDrive,
  Headset,
  History,
  House,
  Inbox,
  Info,
  KeyRound,
  Landmark,
  Laptop,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  Lock,
  LockOpen,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Maximize,
  Menu,
  MessageSquare,
  Minimize,
  Minus,
  Monitor,
  MonitorSmartphone,
  Moon,
  Network,
  OctagonX,
  Palette,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  PanelsTopLeft,
  Pencil,
  Phone,
  Pin,
  Plus,
  Power,
  QrCode,
  RefreshCcw,
  RefreshCw,
  Rocket,
  RotateCcw,
  Save,
  ScanSearch,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Siren,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Table2,
  Tags,
  Timer,
  Trash2,
  TriangleAlert,
  Undo2,
  Unplug,
  Upload,
  User,
  UserPlus,
  Users,
  Webhook,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

export type SemanticIcon = LucideIcon;
export type IconProps = LucideProps;

function defineIcon(name: string, Glyph: LucideIcon): SemanticIcon {
  const Icon = forwardRef<SVGSVGElement, IconProps>(({ size = '1em', strokeWidth = 1.75, style, ...props }, ref) => {
    const labelled = props['aria-label'] || props['aria-labelledby'];
    return (
      <Glyph
        ref={ref}
        size={size}
        strokeWidth={strokeWidth}
        data-icon-name={name}
        role={labelled ? 'img' : undefined}
        aria-hidden={labelled ? undefined : true}
        className='inline-block'
        style={{ verticalAlign: '-0.125em', ...style }}
        {...props}
      />
    );
  });
  Icon.displayName = `${name}Icon`;
  return Icon;
}

// Actions
export const AddIcon = /* @__PURE__ */ defineIcon('Add', Plus);
export const AddAppIcon = /* @__PURE__ */ defineIcon('AddApp', Grid2X2Plus);
export const AddUserIcon = /* @__PURE__ */ defineIcon('AddUser', UserPlus);
export const BackIcon = /* @__PURE__ */ defineIcon('Back', ArrowLeft);
export const CancelCircleIcon = /* @__PURE__ */ defineIcon('CancelCircle', CircleX);
export const CheckIcon = /* @__PURE__ */ defineIcon('Check', Check);
export const CloseIcon = /* @__PURE__ */ defineIcon('Close', X);
export const CopyIcon = /* @__PURE__ */ defineIcon('Copy', Copy);
export const DeleteIcon = /* @__PURE__ */ defineIcon('Delete', Trash2);
export const DownloadIcon = /* @__PURE__ */ defineIcon('Download', Download);
export const EditIcon = /* @__PURE__ */ defineIcon('Edit', Pencil);
export const EnterIcon = /* @__PURE__ */ defineIcon('Enter', CornerDownLeft);
export const ExportIcon = /* @__PURE__ */ defineIcon('Export', FileOutput);
export const FilterIcon = /* @__PURE__ */ defineIcon('Filter', Funnel);
export const ForwardIcon = /* @__PURE__ */ defineIcon('Forward', ArrowRight);
export const FullscreenIcon = /* @__PURE__ */ defineIcon('Fullscreen', Maximize);
export const ExitFullscreenIcon = /* @__PURE__ */ defineIcon('ExitFullscreen', Minimize);
export const LaunchIcon = /* @__PURE__ */ defineIcon('Launch', Rocket);
export const LinkIcon = /* @__PURE__ */ defineIcon('Link', Link2);
export const LockIcon = /* @__PURE__ */ defineIcon('Lock', Lock);
export const LoginIcon = /* @__PURE__ */ defineIcon('Login', LogIn);
export const LogoutIcon = /* @__PURE__ */ defineIcon('Logout', LogOut);
export const MoreIcon = /* @__PURE__ */ defineIcon('More', Ellipsis);
export const OpenExternalIcon = /* @__PURE__ */ defineIcon('OpenExternal', ExternalLink);
export const PauseIcon = /* @__PURE__ */ defineIcon('Pause', CirclePause);
export const PinIcon = /* @__PURE__ */ defineIcon('Pin', Pin);
export const PlayIcon = /* @__PURE__ */ defineIcon('Play', CirclePlay);
export const PowerIcon = /* @__PURE__ */ defineIcon('Power', Power);
export const RefreshIcon = /* @__PURE__ */ defineIcon('Refresh', RefreshCw);
export const RemoveIcon = /* @__PURE__ */ defineIcon('Remove', CircleMinus);
export const ResetIcon = /* @__PURE__ */ defineIcon('Reset', RotateCcw);
export const RollbackIcon = /* @__PURE__ */ defineIcon('Rollback', Undo2);
export const SaveIcon = /* @__PURE__ */ defineIcon('Save', Save);
export const SearchIcon = /* @__PURE__ */ defineIcon('Search', Search);
export const SendIcon = /* @__PURE__ */ defineIcon('Send', Send);
export const StopIcon = /* @__PURE__ */ defineIcon('Stop', Ban);
export const SwitchIcon = /* @__PURE__ */ defineIcon('Switch', ArrowLeftRight);
export const SyncIcon = /* @__PURE__ */ defineIcon('Sync', RefreshCcw);
export const UnlockIcon = /* @__PURE__ */ defineIcon('Unlock', LockOpen);
export const UploadIcon = /* @__PURE__ */ defineIcon('Upload', Upload);
export const ViewIcon = /* @__PURE__ */ defineIcon('View', Eye);

// Navigation
export const AppsIcon = /* @__PURE__ */ defineIcon('Apps', LayoutGrid);
export const BackChevronIcon = /* @__PURE__ */ defineIcon('BackChevron', ChevronLeft);
export const CollapseSidebarIcon = /* @__PURE__ */ defineIcon('CollapseSidebar', PanelLeftClose);
export const DashboardIcon = /* @__PURE__ */ defineIcon('Dashboard', LayoutDashboard);
export const DownIcon = /* @__PURE__ */ defineIcon('Down', ChevronDown);
export const ExpandSidebarIcon = /* @__PURE__ */ defineIcon('ExpandSidebar', PanelLeftOpen);
export const FolderIcon = /* @__PURE__ */ defineIcon('Folder', Folder);
export const HomeIcon = /* @__PURE__ */ defineIcon('Home', House);
export const LayoutIcon = /* @__PURE__ */ defineIcon('Layout', PanelsTopLeft);
export const ListIcon = /* @__PURE__ */ defineIcon('List', List);
export const MenuIcon = /* @__PURE__ */ defineIcon('Menu', Menu);
export const NextIcon = /* @__PURE__ */ defineIcon('Next', ChevronRight);
export const NumberedListIcon = /* @__PURE__ */ defineIcon('NumberedList', ListOrdered);
export const OpenIcon = /* @__PURE__ */ defineIcon('Open', ArrowUpRight);
export const SidebarIcon = /* @__PURE__ */ defineIcon('Sidebar', PanelLeft);
export const TableIcon = /* @__PURE__ */ defineIcon('Table', Table2);
export const UpIcon = /* @__PURE__ */ defineIcon('Up', ChevronUp);

// Identity
export const AccountIcon = /* @__PURE__ */ defineIcon('Account', User);
export const AgentIcon = /* @__PURE__ */ defineIcon('Agent', Bot);
export const AuditIcon = /* @__PURE__ */ defineIcon('Audit', ClipboardList);
export const BuildingIcon = /* @__PURE__ */ defineIcon('Building', Building2);
export const CertificateIcon = /* @__PURE__ */ defineIcon('Certificate', ShieldCheck);
export const FingerprintIcon = /* @__PURE__ */ defineIcon('Fingerprint', Fingerprint);
export const KeyIcon = /* @__PURE__ */ defineIcon('Key', KeyRound);
export const OrganizationIcon = /* @__PURE__ */ defineIcon('Organization', Network);
export const ProfileIcon = /* @__PURE__ */ defineIcon('Profile', ContactRound);
export const QrCodeIcon = /* @__PURE__ */ defineIcon('QrCode', QrCode);
export const SecurityIcon = /* @__PURE__ */ defineIcon('Security', Shield);
export const SecurityAlertIcon = /* @__PURE__ */ defineIcon('SecurityAlert', ShieldAlert);
export const SecurityScanIcon = /* @__PURE__ */ defineIcon('SecurityScan', ScanSearch);
export const TeamIcon = /* @__PURE__ */ defineIcon('Team', Users);
export const TenantIcon = /* @__PURE__ */ defineIcon('Tenant', Landmark);

// Status
export const ActivityIcon = /* @__PURE__ */ defineIcon('Activity', Activity);
export const AlertIcon = /* @__PURE__ */ defineIcon('Alert', Siren);
export const BugIcon = /* @__PURE__ */ defineIcon('Bug', Bug);
export const DecreaseIcon = /* @__PURE__ */ defineIcon('Decrease', ArrowDown);
export const ErrorIcon = /* @__PURE__ */ defineIcon('Error', OctagonX);
export const HelpIcon = /* @__PURE__ */ defineIcon('Help', CircleQuestionMark);
export const IncreaseIcon = /* @__PURE__ */ defineIcon('Increase', ArrowUp);
export const InfoIcon = /* @__PURE__ */ defineIcon('Info', Info);
export const IssueIcon = /* @__PURE__ */ defineIcon('Issue', CircleAlert);
export const LoadingIcon = /* @__PURE__ */ defineIcon('Loading', LoaderCircle);
export const NotificationIcon = /* @__PURE__ */ defineIcon('Notification', Bell);
export const NotificationActiveIcon = /* @__PURE__ */ defineIcon('NotificationActive', BellRing);
export const StableIcon = /* @__PURE__ */ defineIcon('Stable', Minus);
export const SuccessIcon = /* @__PURE__ */ defineIcon('Success', CircleCheck);
export const WarningIcon = /* @__PURE__ */ defineIcon('Warning', TriangleAlert);

// Content
export const BookIcon = /* @__PURE__ */ defineIcon('Book', BookOpen);
export const CalendarIcon = /* @__PURE__ */ defineIcon('Calendar', Calendar);
export const ChartIcon = /* @__PURE__ */ defineIcon('Chart', ChartColumn);
export const ClockIcon = /* @__PURE__ */ defineIcon('Clock', Clock);
export const DocumentIcon = /* @__PURE__ */ defineIcon('Document', FileText);
export const DocumentSearchIcon = /* @__PURE__ */ defineIcon('DocumentSearch', FileSearch);
export const EmailIcon = /* @__PURE__ */ defineIcon('Email', Mail);
export const HistoryIcon = /* @__PURE__ */ defineIcon('History', History);
export const InboxIcon = /* @__PURE__ */ defineIcon('Inbox', Inbox);
export const LocationIcon = /* @__PURE__ */ defineIcon('Location', MapPin);
export const LogIcon = /* @__PURE__ */ defineIcon('Log', FileClock);
export const MessageIcon = /* @__PURE__ */ defineIcon('Message', MessageSquare);
export const PhoneIcon = /* @__PURE__ */ defineIcon('Phone', Phone);
export const ScheduleIcon = /* @__PURE__ */ defineIcon('Schedule', CalendarClock);
export const SupportIcon = /* @__PURE__ */ defineIcon('Support', Headset);
export const TagsIcon = /* @__PURE__ */ defineIcon('Tags', Tags);
export const TimerIcon = /* @__PURE__ */ defineIcon('Timer', Timer);

// System
export const ApiIcon = /* @__PURE__ */ defineIcon('Api', Unplug);
export const AutomationIcon = /* @__PURE__ */ defineIcon('Automation', Zap);
export const BuildIcon = /* @__PURE__ */ defineIcon('Build', Hammer);
export const ComputeIcon = /* @__PURE__ */ defineIcon('Compute', Cpu);
export const DarkModeIcon = /* @__PURE__ */ defineIcon('DarkMode', Moon);
export const DatabaseIcon = /* @__PURE__ */ defineIcon('Database', Database);
export const DesktopIcon = /* @__PURE__ */ defineIcon('Desktop', Monitor);
export const DevicesIcon = /* @__PURE__ */ defineIcon('Devices', MonitorSmartphone);
export const DiskIcon = /* @__PURE__ */ defineIcon('Disk', HardDrive);
export const ExperimentIcon = /* @__PURE__ */ defineIcon('Experiment', FlaskConical);
export const GlobeIcon = /* @__PURE__ */ defineIcon('Globe', Globe);
export const LaptopIcon = /* @__PURE__ */ defineIcon('Laptop', Laptop);
export const LayersIcon = /* @__PURE__ */ defineIcon('Layers', Layers);
export const LightModeIcon = /* @__PURE__ */ defineIcon('LightMode', Sun);
export const MobileIcon = /* @__PURE__ */ defineIcon('Mobile', Smartphone);
export const PreferencesIcon = /* @__PURE__ */ defineIcon('Preferences', SlidersHorizontal);
export const ProductsIcon = /* @__PURE__ */ defineIcon('Products', Boxes);
export const ServerIcon = /* @__PURE__ */ defineIcon('Server', Server);
export const SettingsIcon = /* @__PURE__ */ defineIcon('Settings', Settings);
export const SparklesIcon = /* @__PURE__ */ defineIcon('Sparkles', Sparkles);
export const ThemeIcon = /* @__PURE__ */ defineIcon('Theme', Palette);
export const ToolsIcon = /* @__PURE__ */ defineIcon('Tools', Wrench);
export const WebhookIcon = /* @__PURE__ */ defineIcon('Webhook', Webhook);
