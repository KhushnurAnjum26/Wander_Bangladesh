// Look and wording for each of the 3 login/registration portals
export const PORTALS = {
  traveller: {
    eyebrow: 'Traveller account',
    loginTitle: 'Welcome back, explorer',
    loginText: 'Log in to book tours, pay securely and manage your trips.',
    registerTitle: 'Start exploring Bangladesh',
    registerText: 'Create a free account to book tours with verified local agencies.',
    side: 'bg-[#1e3d28]', accent: 'bg-[#c4602a] hover:bg-[#d4783e]', ring: 'focus:border-[#1e3d28]',
    sideTitle: 'Eight divisions. One journey.',
    sideText: 'Tea gardens, mangrove forests, hill tracts and the longest sea beach in the world.',
    loginPage: 'login', registerPage: 'register',
  },
  agency: {
    eyebrow: 'Agency partner portal',
    loginTitle: 'Agency login',
    loginText: 'Manage your tour packages and confirm traveller bookings.',
    registerTitle: 'Become a partner agency',
    registerText: 'List your tours on Wander Bangladesh. Our team verifies every agency before it goes live.',
    side: 'bg-[#7a3b18]', accent: 'bg-[#1e3d28] hover:bg-[#2d5a3c]', ring: 'focus:border-[#c4602a]',
    sideTitle: 'Reach travellers across Bangladesh',
    sideText: 'Publish packages, receive bookings and get paid through bKash, Nagad and cards.',
    loginPage: 'agency-login', registerPage: 'agency-register',
  },
  admin: {
    eyebrow: 'Restricted area',
    loginTitle: 'Admin login',
    loginText: 'For Wander Bangladesh staff only.',
    side: 'bg-[#132818]', accent: 'bg-[#132818] hover:bg-[#1e3d28]', ring: 'focus:border-[#132818]',
    sideTitle: 'Operations command center',
    sideText: 'New admin accounts are created by an existing admin from the dashboard.',
    loginPage: 'admin-login', registerPage: null, // no public admin sign-up
  },
};

export const DIVISION_OPTIONS = ['dhaka', 'chattogram', 'sylhet', 'khulna', 'rajshahi', 'rangpur', 'mymensingh', 'barishal'];
