const mongoose = require("mongoose");

const connectDB = async () => {
    await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000
    });

    console.log(
        `MongoDB Connected: ${mongoose.connection.name}`
    );
};

module.exports = connectDB;