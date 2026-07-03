import { extendTheme } from '@mui/joy/styles';
import { accordionSummaryClasses } from '@mui/joy/AccordionSummary';
import { TbChevronDown } from 'react-icons/tb';
import { Poppins, Source_Code_Pro } from 'next/font/google';
import type { InputOwnerState } from '@mui/joy/Input';

// Type declarations
declare module '@mui/joy/styles' {
	interface BreakpointOverrides {
		tablet: true;
	}
}

declare module '@mui/joy/Button' {
	interface ButtonPropsColorOverrides {
		secondary: true;
	}
}

declare module '@mui/joy/Select' {
	interface SelectPropsSizeOverrides {
		md: true;
		lg: true;
	}
	interface SelectPropsVariantOverrides {
		plain: true;
		outlined: true;
		soft: true;
		solid: true;
	}
	interface SelectPropsSlots {
		indicator?: true;
	}
}

// Font initialization
const poppins = Poppins({
	subsets: ['latin'],
	weight: ['300', '400', '500', '600', '700', '800'],
	display: 'swap',
});

const sourceCodePro = Source_Code_Pro({
	subsets: ['latin'],
	display: 'swap',
});

const KRONA_TITLE_FONT_WEIGHT = 600;

const theme = extendTheme({
	breakpoints: {
		values: {
			xs: 0,
			sm: 600,
			tablet: 800,
			md: 900,
			lg: 1200,
			xl: 1536,
		},
	},
	fontFamily: {
		body: poppins.style.fontFamily,
		display: poppins.style.fontFamily,
		code: sourceCodePro.style.fontFamily,
	},
	typography: {
		h1: { fontWeight: KRONA_TITLE_FONT_WEIGHT },
		h2: { fontWeight: KRONA_TITLE_FONT_WEIGHT },
		h3: { fontWeight: KRONA_TITLE_FONT_WEIGHT },
		h4: { fontWeight: KRONA_TITLE_FONT_WEIGHT },
		'title-lg': { fontWeight: KRONA_TITLE_FONT_WEIGHT },
		'title-md': { fontWeight: KRONA_TITLE_FONT_WEIGHT },
		'title-sm': { fontWeight: KRONA_TITLE_FONT_WEIGHT },
	},
	components: {
		JoyButton: {
			defaultProps: {
				color: 'primary',
			},
			styleOverrides: {
				root: ({ ownerState }) => ({
					fontFamily: poppins.style.fontFamily,
					borderRadius: '999px',
					minHeight: 'var(--krona-control-height, 32px)',
					height: 'var(--krona-control-height, 32px)',
					maxHeight: 'var(--krona-control-height, 32px)',
					...(ownerState.color === 'primary' &&
						ownerState.variant === 'solid' && {
							backgroundColor: '#34B3F1',
							border: '1px solid #34B3F1',
							color: '#050B0F',
							minWidth: 'unset',
							transition:
								'background-color 0.3s ease, box-shadow 0.3s ease, transform 0.2s ease',
							'&:hover': {
								backgroundColor: '#51C6FF',
								border: '1px solid #81D6FF',
								boxShadow: 'var(--krona-accent-shadow)',
							},
							'&&': { fontWeight: 600 },
						}),

					...(ownerState.color === 'secondary' &&
						ownerState.variant === 'outlined' && {
							border: '1px solid #355067',
							color: '#ffffff',
							backgroundColor: 'transparent',
							minWidth: 'unset',
							transition: 'border-color 0.2s ease, background-color 0.2s ease',
							'&:hover': {
								backgroundColor: '#091D29',
								borderColor: '#567691',
							},
							'&&': { fontWeight: 500 },
						}),
					...(ownerState.color === 'secondary' &&
						ownerState.variant === 'outlined' &&
						ownerState.size === 'sm' && {
							border: '1px solid #444444',
							color: '#ffffff',
							backgroundColor: 'transparent',
							minHeight: '32px',
							padding: '0px 8px',
							minWidth: 'unset',
							transition: 'border-color 0.2s ease, background-color 0.2s ease',
							'&:hover': {
								backgroundColor: '#222',
								borderColor: '#666',
							},
							'&&': { fontWeight: 500 },
						}),
					...(ownerState.color === 'secondary' &&
						ownerState.variant === 'plain' && {
							color: '#ffffff',
							backgroundColor: 'transparent',
							padding: '0 8px',
							minHeight: 'auto',
							transition: 'border-color 0.2s ease, background-color 0.2s ease',
							'&:hover': {
								backgroundColor: 'transparent',
								textUnderlineOffset: '4px',
							},
							'&:active': {
								transform: 'none',
							},
							'&&': {
								fontWeight: 500,
							},
						}),
				}),
			},
		},

		JoyTabs: {
			styleOverrides: {
				root: {
					fontFamily: poppins.style.fontFamily,
				},
			},
		},

		JoyTab: {
			styleOverrides: {
				root: {
					fontFamily: poppins.style.fontFamily,
					borderRadius: '999px',
					minHeight: 'var(--krona-control-height, 32px)',
					height: 'var(--krona-control-height, 32px)',
					maxHeight: 'var(--krona-control-height, 32px)',
				},
			},
		},

		JoySelect: {
			defaultProps: {
				variant: 'outlined',
				color: 'neutral',
				slotProps: {
					indicator: {
						component: TbChevronDown,
						sx: {
							color: 'var(--krona-text-muted)',
							transition: 'transform 0.2s ease',
							'&[data-joy-open]': {
								transform: 'rotate(-180deg)',
							},
							marginLeft: '4px',
						},
					},
					listbox: {
						sx: {
							borderRadius: '16px',
							background: 'var(--krona-dropdown-bg)',
							border: '1px solid rgba(255, 255, 255, 0.16)',
							backdropFilter: 'blur(24px) saturate(180%)',
							WebkitBackdropFilter: 'blur(24px) saturate(180%)',
							boxShadow: 'none',
							color: 'var(--krona-text)',
							'--List-padding': '6px',
							'--List-radius': '16px',
							'--ListItem-radius': '10px',
						},
					},
				},
			},
			styleOverrides: {
				root: () => ({
					borderRadius: '16px',
					fontSize: 'var(--krona-control-font-size, 14px)',
					minHeight: 'var(--krona-control-height, 32px)',
					border: '1px solid var(--krona-input-border)',
					background: 'var(--krona-dropdown-bg)',
					padding: '0 12px',
					fontFamily: poppins.style.fontFamily,
					transition: 'border-color 0.2s ease, background-color 0.2s ease',
					color: 'var(--krona-text)',
					boxShadow: 'none',
					'& [class*=selectedValue]': {
						paddingRight: '8px',
						color: 'var(--krona-text)',
					},
					'&:hover': {
						borderColor: 'var(--krona-input-border)',
						backgroundColor: 'rgba(255, 255, 255, 0.24)',
					},
					'&:focus-within': {
						borderColor: 'var(--krona-input-border)',
						outline: 'none',
						boxShadow: 'none',
					},
					'&::before, &::after, fieldset': {
						border: 'none',
						outline: 'none',
						boxShadow: 'none',
					},
				}),
			},
		},

		JoyMenu: {
			styleOverrides: {
				root: {
					borderRadius: '16px',
					background: 'var(--krona-dropdown-bg)',
					border: '1px solid rgba(255, 255, 255, 0.16)',
					backdropFilter: 'blur(24px) saturate(180%)',
					WebkitBackdropFilter: 'blur(24px) saturate(180%)',
					boxShadow: 'none',
					color: 'var(--krona-text)',
					overflow: 'hidden',
					'--List-padding': '6px',
					'--List-radius': '16px',
					'--ListItem-radius': '10px',
				},
			},
		},

		JoyMenuItem: {
			styleOverrides: {
				root: {
					borderRadius: '10px',
					color: 'var(--krona-text)',
					fontFamily: poppins.style.fontFamily,
					fontSize: 'var(--krona-control-font-size, 14px)',
					'&:hover': {
						backgroundColor: 'var(--krona-secondary-bg)',
					},
				},
			},
		},

		JoyList: {
			styleOverrides: {
				root: {
					'--List-padding': '6px',
					'--List-radius': '16px',
					backgroundColor: 'transparent',
					fontFamily: poppins.style.fontFamily,
				},
			},
		},

		JoyOption: {
			styleOverrides: {
				root: {
					color: 'var(--krona-text)',
					fontSize: 'var(--krona-control-font-size, 14px)',
					padding: '8px 12px',
					borderRadius: '10px',
					fontFamily: poppins.style.fontFamily,
					'&:hover': {
						backgroundColor: 'var(--krona-secondary-bg)',
					},
					'&[aria-selected="true"]': {
						backgroundColor: 'var(--krona-secondary-bg)',
						fontWeight: 600,
					},
				},
			},
		},

		JoyRadio: {
			styleOverrides: {
				radio: {
					backgroundColor: 'transparent',
					color: 'transparent',
					borderWidth: 2,
					borderColor: '#444',
					fontFamily: poppins.style.fontFamily,
					'&.Mui-checked': {
						borderColor: '#EDB772',
						color: '#EDB772',
					},
					'&:hover': {
						backgroundColor: '#222',
					},
				},
			},
		},

		JoyInput: {
			styleOverrides: {
				input: {
					'&::placeholder': {
						color: 'var(--krona-placeholder-color, var(--krona-text-muted, #aaa))',
						opacity: 1,
						transition: 'opacity 0.15s ease',
					},
					'&:not(:placeholder-shown)::placeholder': {
						opacity: 0,
					},
				},
			},
		},

		JoyTextarea: {
			defaultProps: {
				color: 'primary',
				variant: 'outlined',
			},
			styleOverrides: {
				root: ({ ownerState }) => ({
					borderRadius: '12px',
					fontSize: '14px',
					fontFamily: poppins.style.fontFamily,
					transition: 'border-color 0.2s ease, background-color 0.2s ease',
					'--Textarea-paddingBlock': 'calc(0.5rem - 1px)',
					'--Textarea-minHeight': '40px',
					border: '1px solid #444',
					backgroundColor: 'transparent',
					color: '#fff',
					'&:hover': {
						borderColor: '#666',
						backgroundColor: 'transparent',
					},
					'&:focus-within': {
						borderColor: '#aaa',
						outline: 'none',
						boxShadow: 'none',
					},
					'&::before, &::after, fieldset': {
						border: 'none',
						outline: 'none',
						boxShadow: 'none',
					},
				}),
				textarea: {
					fontFamily: poppins.style.fontFamily,
					'&::placeholder': {
						color: 'var(--krona-placeholder-color, var(--krona-text-muted, #aaa))',
						opacity: 1,
						transition: 'opacity 0.15s ease',
					},
					'&:not(:placeholder-shown)::placeholder': {
						opacity: 0,
					},
				},
			},
		},
	},
});

export default theme;
