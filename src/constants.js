// Domains
export const LAWNMOWER_SERVICE = 'lawn_mower';
export const VACUUM_SERVICE = 'vacuum';

// Services
export const ACTION_START = 'start_mowing';
export const ACTION_PAUSE = 'pause';
export const ACTION_DOCK = 'dock';
export const ACTION_EDGECUT = 'edgecut';
export const ACTION_STOP = 'stop';

// Vacuum services
export const ACTION_TURN_ON = 'turn_on';
export const ACTION_FAN_SPEED = 'set_fan_speed';
export const ACTION_LOCATE = 'locate';
export const ACTION_CLEAN_SPOT = 'clean_spot';

// Selectors (zone / fan speed)
export const ACTION_SELECT_ZONE = 'select_zone';

// Action buttons
export const ACTION_BUTTONS = {
  [ACTION_START]: {
    icon: 'mdi:play',
    action: LAWNMOWER_SERVICE + '.' + ACTION_START,
  },
  [ACTION_TURN_ON]: {
    icon: 'mdi:play',
    action: LAWNMOWER_SERVICE + '.' + ACTION_TURN_ON,
  },
  [ACTION_EDGECUT]: {
    icon: 'mdi:motion-play',
    action: 'button.press',
  },
  [ACTION_PAUSE]: {
    icon: 'mdi:pause',
    action: LAWNMOWER_SERVICE + '.' + ACTION_PAUSE,
  },
  [ACTION_DOCK]: {
    icon: 'mdi:home-import-outline',
    action: LAWNMOWER_SERVICE + '.' + ACTION_DOCK,
  },
  [ACTION_STOP]: {
    icon: 'mdi:stop',
    action: LAWNMOWER_SERVICE + '.' + ACTION_STOP,
  },
  [ACTION_SELECT_ZONE]: {
    icon: 'mdi:map-marker-radius',
    action: 'select.select_option',
  },
  [ACTION_FAN_SPEED]: {
    icon: 'mdi:fan',
    action: LAWNMOWER_SERVICE + '.' + ACTION_FAN_SPEED,
  },
  [ACTION_LOCATE]: {
    icon: 'mdi:map-marker',
    action: LAWNMOWER_SERVICE + '.' + ACTION_LOCATE,
  },
  [ACTION_CLEAN_SPOT]: {
    icon: 'mdi:target-variant',
    action: LAWNMOWER_SERVICE + '.' + ACTION_CLEAN_SPOT,
  },
};

// Поддерживаемые домены (единый источник истины для карты, редактора и пикера)
// Supported domains (single source of truth for card, editor, and picker)
export const SUPPORTED_DOMAINS = [LAWNMOWER_SERVICE, VACUUM_SERVICE];

// Каноническое действие карты → сервис домена
// Canonical card action → domain service
export const DOMAIN_SERVICE_MAP = {
  [LAWNMOWER_SERVICE]: {
    [ACTION_START]: 'start_mowing',
    [ACTION_PAUSE]: 'pause',
    [ACTION_DOCK]: 'dock',
    [ACTION_STOP]: 'stop',
  },
  [VACUUM_SERVICE]: {
    [ACTION_TURN_ON]: 'turn_on',
    [ACTION_START]: 'start',
    [ACTION_STOP]: 'stop',
    [ACTION_PAUSE]: 'pause',
    [ACTION_DOCK]: 'return_to_base',
    [ACTION_FAN_SPEED]: 'set_fan_speed',
    [ACTION_LOCATE]: 'locate',
    [ACTION_CLEAN_SPOT]: 'clean_spot',
  },
};

// Bitmasks for supported_features (HA: LawnMowerEntityFeature / VacuumEntityFeature)
export const DOMAIN_FEATURES = {
  [LAWNMOWER_SERVICE]: { START: 1, PAUSE: 2, DOCK: 4, STOP: 8 }, // START = START_MOWING
  [VACUUM_SERVICE]: {
    TURN_ON:  1,
    TURN_OFF: 2,
    PAUSE: 4,
    STOP: 8,
    DOCK: 16, // DOCK = RETURN_HOME
    FAN_SPEED: 32,
    BATTERY: 64,
    STATUS: 128,
    SEND_COMMAND: 256,
    CLEAN_SPOT: 512,
    LOCATE: 1024,
    MAP: 2048,
    STATE: 4096,
    START: 8192,
    CLEAN_AREA: 16384,
  },
};

// States
// 1. Backward compatibility for editor
export const STATE_UNAVAILABLE = 'unavailable';

// Поведение карточки при недоступной сущности (unavailable_mode)
export const UNAVAILABLE_MODE_MESSAGE = 'message';
export const UNAVAILABLE_MODE_WINTER = 'winter';
export const UNAVAILABLE_MODE_HIDDEN = 'hidden';
export const UNAVAILABLE_MODES = [
  UNAVAILABLE_MODE_MESSAGE,
  UNAVAILABLE_MODE_WINTER,
  UNAVAILABLE_MODE_HIDDEN,
];
export const STATE_UNKNOWN = 'unknown';

// 2. Common states (shared by all domains)
export const COMMON_STATES = {
  DOCKED: 'docked',
  PAUSED: 'paused',
  RETURNING: 'returning',
  ERROR: 'error',
  IDLE: 'idle',
  UNAVAILABLE: STATE_UNAVAILABLE,
};

// 3. Map of domains (for iteration or fallback)
export const DOMAIN_STATES = {
  [LAWNMOWER_SERVICE]: {
    ...COMMON_STATES,
    MOWING: 'mowing',
    EDGECUT: 'edgecut',
    ESCAPED_DIGITAL_FENCE: 'escaped_digital_fence',
    RAINDELAY: 'rain_delayed',
    SEARCHING_ZONE: 'searching_zone',
    STARTING: 'starting',
    ZONING: 'zoning',
  },
  [VACUUM_SERVICE]: {
    ...COMMON_STATES,
    CLEANING: 'cleaning',
    ON: 'on',
  },
};

// Settings
export const BATTERYCARD = 'battery';
export const INFOCARD = 'info';
export const STATISTICSCARD = 'statistics';

// ─── Translation keys (из MTrab/landroid_cloud) ──────────────────────────────
// Используются для поиска сущностей через hass.entities[id].translation_key
// Не зависят от языка и переименований пользователем

// Toolbar / status
export const TK_BUTTON_EDGECUT = 'edge_cut';
export const TK_SELECT_ZONE = 'zone';
export const TK_SWITCH_LOCK = 'lock';
export const TK_SWITCH_PARTY = 'party_mode';
export const TK_SENSOR_RAINDELAY = 'rain_delay_remaining';
export const TK_SENSOR_NEXT_SCHEDULE = 'next_schedule';
export const TK_SENSOR_WIFI = 'rssi';
export const TK_SENSOR_DAILY_PROGRESS = 'daily_progress';
export const TK_SENSOR_ERROR = 'error';
export const TK_SENSOR_LAST_UPDATE = 'last_update';

// Battery card
export const TK_SENSOR_BATTERY = 'battery';
export const TK_SENSOR_BATTERY_CYCLES_TOTAL = 'battery_charge_cycles_total';
export const TK_SENSOR_BATTERY_CYCLES_RESET = 'battery_charge_cycles_current';
export const TK_SENSOR_BATTERY_TEMP = 'battery_temperature';
export const TK_SENSOR_BATTERY_VOLTAGE = 'battery_voltage';
export const TK_SENSOR_CHARGING = 'charging';

// Info card
export const TK_SENSOR_RAIN_SENSOR = 'rain_sensor';
export const TK_SENSOR_PITCH = 'pitch';
export const TK_SENSOR_ROLL = 'roll';
export const TK_SENSOR_YAW = 'yaw';

// Statistics card
export const TK_SENSOR_RUNTIME_TOTAL = 'mower_runtime_total';
export const TK_SENSOR_DISTANCE_TOTAL = 'distance_driven_total';
export const TK_SENSOR_BLADE_TOTAL = 'blade_runtime_total';
export const TK_SENSOR_BLADE_CURRENT = 'blade_runtime_current';
export const TK_SENSOR_BLADE_RESET_AT = 'blade_runtime_reset_at';
export const TK_SENSOR_BLADE_RESET_TIME = 'blade_runtime_reset_time';

// CARD_MAP with translation_key
export const CARD_MAP = {
  [BATTERYCARD]: {
    labelPosition: 1,
    translationKeys: [
      TK_SENSOR_BATTERY,
      TK_SENSOR_BATTERY_CYCLES_TOTAL,
      TK_SENSOR_BATTERY_CYCLES_RESET,
      TK_SENSOR_BATTERY_TEMP,
      TK_SENSOR_BATTERY_VOLTAGE,
      TK_SENSOR_CHARGING,
    ],
  },
  [INFOCARD]: {
    labelPosition: 2,
    translationKeys: [
      TK_SENSOR_WIFI,
      TK_SENSOR_RAINDELAY,
      TK_SENSOR_RAIN_SENSOR,
      TK_SENSOR_NEXT_SCHEDULE,
      TK_SENSOR_PITCH,
      TK_SENSOR_ROLL,
      TK_SENSOR_YAW,
      TK_SENSOR_ERROR,
      TK_SENSOR_LAST_UPDATE,
      TK_SENSOR_DAILY_PROGRESS,
    ],
  },
  [STATISTICSCARD]: {
    labelPosition: 0,
    translationKeys: [
      TK_SENSOR_RUNTIME_TOTAL,
      TK_SENSOR_DISTANCE_TOTAL,
      TK_SENSOR_BLADE_TOTAL,
      TK_SENSOR_BLADE_CURRENT,
      TK_SENSOR_BLADE_RESET_AT,
      TK_SENSOR_BLADE_RESET_TIME,
    ],
  },
};

// Fallback grouping for integrations that don't use Landroid Cloud translation
// keys (e.g. Mammotion, Husqvarna Automower, Navimow).
// When translation_key lookup returns no entities, card slots are filled by
// matching sensor device_class against these lists.
export const DEVICE_CLASS_MAP = {
  [BATTERYCARD]: [
    'battery', // battery level %
    'voltage', // battery voltage
    'current', // charging current
  ],
  [INFOCARD]: [
    'signal_strength', // wifi / ble rssi
    'timestamp', // next_schedule, error timestamps
    'speed', // mowing speed
  ],
  [STATISTICSCARD]: [
    'distance', // blade height, maintenance distance
    'duration', // elapsed_time, total_time, blade runtime, etc.
  ],
};

// ─── Image source modes ────────────────────
// 'ha'      — standard animated HA element (ha-state-control-*-status)
// 'default' — bundled landroid.svg
// any other string — user URL or media-source:// link
export const IMAGE_HA = 'ha';
export const IMAGE_DEFAULT = 'default';

export const HA_STATE_IMAGE_TAGS = {
  vacuum: 'ha-state-control-vacuum-status',
  lawn_mower: 'ha-state-control-lawn_mower-status',
};
