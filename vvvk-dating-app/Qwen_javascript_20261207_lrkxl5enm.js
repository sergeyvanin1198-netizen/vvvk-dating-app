// server.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Подключение к MongoDB
mongoose.connect('mongodb://localhost:27017/vk_booking', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

// Схема записи
const bookingSchema = new mongoose.Schema({
    serviceId: Number,
    serviceName: String,
    date: String,
    time: String,
    clientName: String,
    clientPhone: String,
    clientComment: String,
    userId: Number,
    status: { type: String, default: 'active' },
    createdAt: { type: Date, default: Date.now }
});

const Booking = mongoose.model('Booking', bookingSchema);

// API Routes

// Получить все услуги
app.get('/api/services', (req, res) => {
    const services = [
        { id: 1, name: 'Стрижка мужская', price: '800 ₽', duration: '45 мин' },
        { id: 2, name: 'Стрижка женская', price: '1200 ₽', duration: '60 мин' },
        { id: 3, name: 'Окрашивание волос', price: '2500 ₽', duration: '120 мин' },
        { id: 4, name: 'Маникюр', price: '1000 ₽', duration: '60 мин' },
        { id: 5, name: 'Педикюр', price: '1200 ₽', duration: '75 мин' }
    ];
    res.json(services);
});

// Создать запись
app.post('/api/bookings', async (req, res) => {
    try {
        const booking = new Booking(req.body);
        await booking.save();
        
        // Отправляем уведомление через VK API
        await sendVKNotification(booking);
        
        res.status(201).json({ success: true, booking });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Получить записи пользователя
app.get('/api/bookings/:userId', async (req, res) => {
    try {
        const bookings = await Booking.find({ 
            userId: req.params.userId,
            status: 'active'
        }).sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Отменить запись
app.put('/api/bookings/:id/cancel', async (req, res) => {
    try {
        const booking = await Booking.findByIdAndUpdate(
            req.params.id,
            { status: 'cancelled' },
            { new: true }
        );
        res.json({ success: true, booking });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Проверка доступности времени
app.get('/api/availability', async (req, res) => {
    const { date, time, serviceId } = req.query;
    
    try {
        const existingBooking = await Booking.findOne({
            date,
            time,
            serviceId,
            status: 'active'
        });
        
        res.json({ available: !existingBooking });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Отправка уведомления через VK API
async function sendVKNotification(booking) {
    // Здесь интеграция с VK API для отправки сообщений
    console.log(`Notification sent to user ${booking.userId}`);
}

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});