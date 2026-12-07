export const menuItems = [
    { path: '/dashboard', label: 'Dashboard', short: 'DB', roles: ['Admin', 'Mechanic', 'Owner'] },
    { path: '/motorcycles', label: 'Motorcycles', short: 'MC', roles: ['Admin', 'Owner'] },
    { path: '/requests', label: 'Service requests', short: 'SR', roles: ['Admin', 'Mechanic', 'Owner'] },
    { path: '/jobs', label: 'My jobs', short: 'JB', roles: ['Mechanic'] },
    { path: '/parts', label: 'Spare parts', short: 'SP', roles: ['Admin', 'Mechanic'] },
    { path: '/repairs/parts', label: 'Record parts', short: 'RP', roles: ['Mechanic'] },
    { path: '/garages', label: 'Garages', short: 'GR', roles: ['Admin'] },
    { path: '/reports', label: 'Reports', short: 'RP', roles: ['Admin'] },
    { path: '/users', label: 'Manage users', short: 'US', roles: ['Admin'] },
    { path: '/my-repairs', label: 'Repair costs', short: 'RC', roles: ['Owner'] },
]


