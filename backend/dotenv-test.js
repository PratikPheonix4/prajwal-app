import dotenv from 'dotenv';
const result = dotenv.config();
console.log('Dotenv result:', result);
console.log('PORT:', process.env.PORT);

