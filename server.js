const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
dotenv.config();

const jwt = require("jsonwebtoken");
const passport = require("passport");
const { Strategy: JwtStrategy, ExtractJwt } = require("passport-jwt");

const userService = require("./user-service.js");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(cors());


const jwtConfig = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderWithScheme("jwt"),
    secretOrKey: process.env.JWT_SECRET
};

passport.use(new JwtStrategy(jwtConfig, (payload, done) => {

    if (!payload) {
        return done(null, false);
    }

    // attach only what is needed
    return done(null, {
        id: payload.id,
        userName: payload.userName
    });
}));

app.use(passport.initialize());

function createToken(user) {

    const body = {
        id: user._id,
        userName: user.userName
    };

    return jwt.sign(body, jwtConfig.secretOrKey);
}


app.post("/api/user/register", (req, res) => {

    userService.registerUser(req.body)
        .then(msg => res.json({ message: msg }))
        .catch(err => res.status(422).json({ message: err }));
});


app.post("/api/user/login", (req, res) => {

    userService.checkUser(req.body)
        .then(user => {
            const token = createToken(user);

            res.json({
                message: "login successful",
                token: token
            });
        })
        .catch(err => res.status(422).json({ message: err }));
});


const auth = passport.authenticate("jwt", { session: false });

app.get("/api/user/favourites", auth, (req, res) => {

    userService.getFavourites(req.user.id)
        .then(data => res.json(data))
        .catch(err => res.status(422).json({ error: err }));
});


app.put("/api/user/favourites/:fav", auth, (req, res) => {

    userService.addFavourite(req.user.id, req.params.fav)
        .then(data => res.json(data))
        .catch(err => res.status(422).json({ error: err }));
});


app.delete("/api/user/favourites/:fav", auth, (req, res) => {

    userService.removeFavourite(req.user.id, req.params.fav)
        .then(data => res.json(data))
        .catch(err => res.status(422).json({ error: err }));
});


userService.connect()
    .then(() => {
        app.listen(PORT, () => console.log(`API running on port ${PORT}`));
    })
    .catch(err => {
        console.log("Error starting server: " + err);
        process.exit(1);
    });
