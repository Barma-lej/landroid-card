export const DEFAULT_LANG = 'en';

export const defaultConfig = {
  // entity: '',
  // camera: '',
  camera_view: 'auto', // 'auto' | 'live'
  camera_controls: false,
  camera_muted: true,
  image: 'ha', // 'ha' — standard animated HA element; 'default' — bundled landroid.svg
  image_size: 4,
  image_left: false,
  show_name: true,
  show_status: true,
  show_toolbar: true,
  show_edgecut: true,
  show_animation: true,
  compact_view: false,
  unavailable_mode: 'message', // 'message' | 'winter' | 'hidden'
  // Гибридные карточки — undefined = используются дефолты из CARD_MAP
  // battery_card: undefined,
  // info_card: undefined,
  // statistics_card: undefined,
  // settings_card: undefined,
};
