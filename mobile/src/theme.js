export const colors = {
  // Backgrounds
  paper: '#F5F3EA',
  panel: '#ffffff',
  card: '#FFFFFF',

  // Text
  ink: '#192923',
  muted: '#52635B',
  moss: '#174D3D',
  gold: '#E8B34A',

  // Lines
  line: '#D8E0D9',
  divider: '#E5EAE5',

  // Map and status
  oxblood: '#8c3b34',
  amber: '#e0a100',
  amberDark: '#6b4b00',
};

// One corner radius per element type, so every screen matches.
export const radius = { pill: 28, card: 18 };

// Lora (serif) for names and titles, Poppins for everything else. All are loaded in App.js.
// Do not add fontWeight next to these: each weight is its own font file.
export const fonts = {
  serif: 'Lora_700Bold',
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semi: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
};