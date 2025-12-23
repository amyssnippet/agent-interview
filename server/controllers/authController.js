const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const transporter = require('../config/nodemailer');

const prisma = new PrismaClient();

const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

const generateToken = (user) => {
    return jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );
};

exports.register = async (req, res) => {
    try {
        const { email, password } = req.body;

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            if (existingUser.isVerified) {
                return res.status(400).json({ error: 'User already exists' });
            } else {
                // Resend OTP logic could go here, but for now we just overwrite/update
                // or we can allow them to proceed to OTP verification if they try to register again
            }
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOTP();
        const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        const user = await prisma.user.upsert({
            where: { email },
            update: {
                password: hashedPassword,
                otp,
                otpExpiry,
                isVerified: false
            },
            create: {
                email,
                password: hashedPassword,
                otp,
                otpExpiry,
                role: 'CANDIDATE',
                provider: 'EMAIL'
            }
        });

        await transporter.sendMail({
            from: process.env.SMTP_EMAIL,
            to: email,
            subject: 'Agent Interview - Verify your email',
            text: `Your OTP is ${otp}. It expires in 10 minutes.`
        });

        res.status(200).json({ message: 'OTP sent to your email' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (user.otp !== otp || user.otpExpiry < new Date()) {
            return res.status(400).json({ error: 'Invalid or expired OTP' });
        }

        await prisma.user.update({
            where: { email },
            data: {
                isVerified: true,
                otp: null,
                otpExpiry: null
            }
        });

        const token = generateToken(user);
        res.status(200).json({ token, user: { id: user.id, email: user.email, role: user.role } });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user || !user.password) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        if (!user.isVerified) {
            return res.status(400).json({ error: 'Email not verified' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = generateToken(user);
        res.status(200).json({ token, user: { id: user.id, email: user.email, role: user.role } });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

exports.googleCallback = (req, res) => {
    // req.user is populated by passport
    const token = generateToken(req.user);
    // Ideally redirect to frontend with token in query param or set cookie
    // For now, return JSON (user might be using Postman/API) or simple redirect
    // res.redirect(`http://localhost:5173/auth/callback?token=${token}`);
    res.status(200).json({ token, user: req.user });
};

exports.githubCallback = (req, res) => {
    const token = generateToken(req.user);
    // res.redirect(`http://localhost:5173/auth/callback?token=${token}`);
    res.status(200).json({ token, user: req.user });
};
