const bcrypt = require('bcryptjs');
const Route = require('./models/Route');
const User = require('./models/User');

async function runSeed() {
  await Route.deleteMany({});
  await User.deleteMany({});

  const route1 = await Route.create({
    name: 'Bhubaneswar - Cuttack',
    routeCode: 'R1',
    stops: [
      { name: 'Bhubaneswar Bus Stand', lat: 20.2961, lng: 85.8245, order: 0 },
      { name: 'Patia', lat: 20.3560, lng: 85.8245, order: 1 },
      { name: 'Chandaka', lat: 20.4100, lng: 85.8100, order: 2 },
      { name: 'Cuttack Bus Stand', lat: 20.4625, lng: 85.8828, order: 3 }
    ]
  });

  const route2 = await Route.create({
    name: 'Puri - Konark',
    routeCode: 'R2',
    stops: [
      { name: 'Puri Bus Stand', lat: 19.8135, lng: 85.8312, order: 0 },
      { name: 'Chandanpur', lat: 19.8600, lng: 85.9000, order: 1 },
      { name: 'Konark', lat: 19.8876, lng: 86.0945, order: 2 }
    ]
  });

  const route3 = await Route.create({
    name: 'Balasore - Bhadrak',
    routeCode: 'R3',
    stops: [
      { name: 'Balasore Bus Stand', lat: 21.4942, lng: 86.9317, order: 0 },
      { name: 'Remuna', lat: 21.4500, lng: 86.8700, order: 1 },
      { name: 'Bhadrak Bus Stand', lat: 21.0574, lng: 86.5155, order: 2 }
    ]
  });

  // Password for ALL test drivers below is: test1234
  const passwordHash = await bcrypt.hash('test1234', 10);

  const drivers = [
    { name: 'Driver One', phone: '9000000001', busId: 'BUS-01' },
    { name: 'Driver Two', phone: '9000000002', busId: 'BUS-02' },
    { name: 'Driver Three', phone: '9000000003', busId: 'BUS-03' }
  ];

  for (const d of drivers) {
    await User.create({ ...d, passwordHash, role: 'driver' });
  }

  return {
    routes: [route1.routeCode, route2.routeCode, route3.routeCode],
    drivers: drivers.map((d) => d.phone)
  };
}

module.exports = { runSeed };
