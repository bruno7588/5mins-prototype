/**
 * DES-374: the background themes a 5Mins program can wear on its page header and
 * certificate. Each is one of the six onboarding mesh gradients (Figma Onboarding
 * 9301:2036, layers `N-gradient-desktop-light` / `N-gradient-desktop-dark`).
 * The certificate always uses the light version, because the certificate stays light.
 */
import theme1Light from '@/assets/programs/themes/theme-1-light.jpg'
import theme1Dark from '@/assets/programs/themes/theme-1-dark.jpg'
import theme2Light from '@/assets/programs/themes/theme-2-light.jpg'
import theme2Dark from '@/assets/programs/themes/theme-2-dark.jpg'
import theme3Light from '@/assets/programs/themes/theme-3-light.jpg'
import theme3Dark from '@/assets/programs/themes/theme-3-dark.jpg'
import theme4Light from '@/assets/programs/themes/theme-4-light.jpg'
import theme4Dark from '@/assets/programs/themes/theme-4-dark.jpg'
import theme5Light from '@/assets/programs/themes/theme-5-light.jpg'
import theme5Dark from '@/assets/programs/themes/theme-5-dark.jpg'
import theme6Light from '@/assets/programs/themes/theme-6-light.jpg'
import theme6Dark from '@/assets/programs/themes/theme-6-dark.jpg'

export type ProgramTheme = 1 | 2 | 3 | 4 | 5 | 6

/** Used when a program has no theme of its own. */
export const DEFAULT_PROGRAM_THEME: ProgramTheme = 4

export const PROGRAM_THEMES: Record<ProgramTheme, { light: string; dark: string }> = {
  1: { light: theme1Light, dark: theme1Dark },
  2: { light: theme2Light, dark: theme2Dark },
  3: { light: theme3Light, dark: theme3Dark },
  4: { light: theme4Light, dark: theme4Dark },
  5: { light: theme5Light, dark: theme5Dark },
  6: { light: theme6Light, dark: theme6Dark },
}
