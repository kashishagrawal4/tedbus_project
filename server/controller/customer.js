const Customer = require('../models/customer');
const token = require('../lib/token');
const { googleClientId } = require('../lib/config');
const { isAdmin } = require('../middleware/auth');
const { wrap, fail } = require('../lib/http');
const bcrypt = require('bcryptjs');

const publicUser = (u) => ({
    _id: String(u._id), name: u.name, email: u.email, gender: u.gender, dateOfBirth: u.dateOfBirth,
    profilePicture: u.profilePicture, isVerified: u.isVerified, language: u.language, isAdmin: isAdmin(u),
});
exports.publicUser = publicUser;

// The server asks Google to verify the ID token; client-supplied name/email are never trusted.
exports.googlelogin = wrap(async (req, res) => {
    const credential = String(req.body.credential || '');
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw fail(401, 'Google sign-in failed');
    const info = await response.json();
    if (info.aud !== googleClientId || String(info.email_verified) !== 'true') throw fail(401, 'Google sign-in failed');
    let customer = await Customer.findOne({ email: info.email });
    if (!customer) {
        customer = await Customer.create({ name: info.name || info.email, email: info.email, googleId: info.sub, profilePicture: info.picture });
    }
    res.json({ token: token.issue(String(customer._id)), customer: publicUser(customer) });
});
// Email and Password Signup
exports.signup = wrap(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!name || !email || password.length < 8) {
        throw fail(400, 'Name, valid email and password of at least 8 characters are required');
    }

    const existingUser = await Customer.findOne({ email });

    if (existingUser) {
        throw fail(409, 'Email already registered. Please login.');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const customer = await Customer.create({
        name,
        email,
        password: hashedPassword
    });

    res.status(201).json({
        token: token.issue(String(customer._id)),
        customer: publicUser(customer)
    });
});


// Email and Password Login
exports.login = wrap(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const customer = await Customer.findOne({ email }).select('+password');

    if (!customer || !customer.password) {
        throw fail(401, 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, customer.password);

    if (!isMatch) {
        throw fail(401, 'Invalid email or password');
    }

    res.json({
        token: token.issue(String(customer._id)),
        customer: publicUser(customer)
    });
});
