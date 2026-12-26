import bcrypt from 'bcryptjs';

// Exam test accounts (published in the exam paper, not real credentials).
export const seedUsers = () =>
  [
    { username: 'student1', name: 'Student One', role: 'student' },
    { username: 'student2', name: 'Student Two', role: 'student' },
    { username: 'staff1', name: 'Staff One', role: 'staff' },
  ].map((user) => ({ ...user, passwordHash: bcrypt.hashSync('pass1234', 10) }));

// name, category, location, total units, units available, description
export const seedEquipment = [
  ['Digital Oscilloscope 100 MHz', 'Electronics', 'Electronics Lab 1', 5, 3, 'Two-channel oscilloscope for viewing and measuring analogue and digital signals.'],
  ['Arduino Uno Starter Kit', 'Embedded', 'IoT Lab', 20, 14, 'Arduino Uno with breadboard, jumper wires, sensors and LEDs for beginner projects.'],
  ['Raspberry Pi 5 (8 GB)', 'Embedded', 'IoT Lab', 10, 6, 'Single-board computer with power supply, case and a 64 GB memory card.'],
  ['Thermal Imaging Camera', 'Measurement', 'Electronics Lab 2', 1, 1, 'Handheld infrared camera for finding hot spots on circuit boards and motors.'],
  ['Logic Analyzer 16-Channel', 'Electronics', 'Electronics Lab 1', 4, 0, 'USB logic analyzer for debugging I2C, SPI and UART buses.'],
  ['Digital Multimeter', 'Measurement', 'Electronics Lab 1', 25, 19, 'Measures voltage, current, resistance and continuity. Test leads included.'],
  ['Soldering Station', 'Workshop', 'Hardware Workshop', 8, 5, 'Temperature-controlled soldering iron with stand, sponge and spare tips.'],
  ['Function Generator', 'Electronics', 'Electronics Lab 1', 6, 4, 'Generates sine, square and triangle waves up to 25 MHz.'],
  ['DC Bench Power Supply', 'Electronics', 'Electronics Lab 2', 10, 7, 'Adjustable 0-30 V, 0-5 A supply with current limiting.'],
  ['3D Printer (FDM)', 'Fabrication', 'Maker Space', 2, 1, 'Desktop printer for PLA and PETG parts up to 220 x 220 x 250 mm.'],
  ['ESP32 Development Board', 'Embedded', 'IoT Lab', 30, 22, 'Wi-Fi and Bluetooth microcontroller board for connected projects.'],
  ['FPGA Development Board', 'Embedded', 'Digital Systems Lab', 12, 8, 'Entry-level FPGA board with switches, LEDs and a seven-segment display.'],
  ['VR Headset', 'Multimedia', 'Graphics Lab', 3, 2, 'Standalone virtual reality headset with two controllers.'],
  ['DSLR Camera', 'Multimedia', 'Media Lab', 4, 0, 'Camera with 18-55 mm lens, battery, charger and carry bag.'],
  ['Network Switch 24-Port', 'Networking', 'Networks Lab', 6, 5, 'Managed gigabit switch for VLAN and routing practice.'],
  ['Wireless Router', 'Networking', 'Networks Lab', 10, 9, 'Dual-band router for wireless configuration exercises.'],
  ['LAN Cable Tester and Crimper', 'Networking', 'Networks Lab', 12, 10, 'Tool set for making and testing RJ45 network cables.'],
  ['Robotic Arm Kit', 'Robotics', 'Robotics Lab', 3, 1, 'Six-axis servo arm with a controller board and gripper.'],
  ['Line-Following Robot Kit', 'Robotics', 'Robotics Lab', 8, 6, 'Two-wheel robot chassis with infrared sensors and a motor driver.'],
  ['Quadcopter Drone', 'Robotics', 'Robotics Lab', 2, 2, 'Programmable training drone with propeller guards and two batteries.'],
  ['LiDAR Sensor Module', 'Robotics', 'Robotics Lab', 4, 3, '360-degree laser scanner for mapping and obstacle detection.'],
  ['Portable Projector', 'Multimedia', 'Media Lab', 5, 4, 'Compact full-HD projector with HDMI cable for presentations.'],
  ['Digital Microscope', 'Measurement', 'Hardware Workshop', 3, 3, 'USB microscope for inspecting solder joints and small components.'],
  ['GPU Workstation', 'Computing', 'AI Lab', 4, 2, 'Desktop with a dedicated graphics card for machine learning coursework.'],
].map(([name, category, location, totalUnits, unitsAvailable, description]) => ({
  name, category, location, totalUnits, unitsAvailable, description,
}));
