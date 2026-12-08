require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  const existingDoctors = await Doctor.countDocuments();
  if (existingDoctors === 0) {
    await Doctor.insertMany([
      {
        name: 'Dr. Meera Desai',
        specialization: 'Cardiology',
        consultationFee: 800,
        isAvailable: true,
      },
      {
        name: 'Dr. Rohan Mehta',
        specialization: 'Dermatology',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Kavita Nair',
        specialization: 'Orthopedics',
        consultationFee: 650,
        isAvailable: false,
      },
      {
        name: 'Dr. Siddharth Joshi',
        specialization: 'General Medicine',
        consultationFee: 400,
        isAvailable: true,
      },
    ]);
    console.log('Seeded 4 doctors (1 unavailable).');
  } else {
    console.log(`Doctors already exist (${existingDoctors}), skipping doctor seed.`);
  }

  const doctorEmail = 'doctor@medislot.com';
  const existingDocUser = await User.findOne({ email: doctorEmail });
  if (!existingDocUser) {
    const hashedPassword = await bcrypt.hash('Doctor@123', 10);
    await User.create({
      name: 'Dr. Meera Desai',
      email: doctorEmail,
      password: hashedPassword,
      phone: '9876500001',
      role: 'doctor',
    });
    console.log('Seeded doctor login account: doctor@medislot.com / Doctor@123');
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
