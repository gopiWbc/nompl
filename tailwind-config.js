tailwind.config = {
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                heading: ['Montserrat', 'sans-serif'],
                menu: ['Outfit', 'sans-serif'],
            },
            colors: {
                brand: {
                    50: '#f8fafc',
                    100: '#f1f5f9',
                    200: '#e2e8f0',
                    300: '#cbd5e1',
                    400: '#94a3b8',
                    500: '#64748b',
                    600: '#475569',
                    700: '#334155',
                    800: '#1e293b', // Deep slate for professional dark areas
                    900: '#0f172a', // Navy slate for footers/heroes
                },
                accent: {
                    light: '#fcd34d',
                    DEFAULT: '#d97706', // Rich amber for oil theme
                    dark: '#b45309'
                }
            },
            keyframes: {
                heartbeat: {
                    '0%, 100%': { transform: 'scale(1)' },
                    '14%': { transform: 'scale(1.05)' },
                    '28%': { transform: 'scale(1)' },
                    '42%': { transform: 'scale(1.05)' },
                    '70%': { transform: 'scale(1)' },
                }
            },
            animation: {
                heartbeat: 'heartbeat 1.5s ease-in-out infinite',
            }
        }
    }
}
