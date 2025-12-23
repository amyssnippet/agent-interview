const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback"
},
    async function (accessToken, refreshToken, profile, cb) {
        try {
            let user = await prisma.user.findUnique({
                where: { email: profile.emails[0].value }
            });

            if (!user) {
                user = await prisma.user.create({
                    data: {
                        email: profile.emails[0].value,
                        provider: 'GOOGLE',
                        role: 'CANDIDATE',
                        isVerified: true
                    }
                });
            }
            return cb(null, user);
        } catch (err) {
            return cb(err, null);
        }
    }
));

passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: "/auth/github/callback"
},
    async function (accessToken, refreshToken, profile, cb) {
        try {
            const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
            // GitHub might not return email if private, handling that would require scope 'user:email' in request
            if (!email) return cb(new Error("No email found in GitHub profile"), null);

            let user = await prisma.user.findUnique({
                where: { email: email }
            });

            if (!user) {
                user = await prisma.user.create({
                    data: {
                        email: email,
                        provider: 'GITHUB',
                        role: 'CANDIDATE',
                        isVerified: true
                    }
                });
            }
            return cb(null, user);
        } catch (err) {
            return cb(err, null);
        }
    }
));

// Serialization is needed if using sessions, but we are using JWT. 
// However, Passport sometimes requires these to be defined.
passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await prisma.user.findUnique({ where: { id } });
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

module.exports = passport;
