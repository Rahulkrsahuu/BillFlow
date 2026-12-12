const mongoose = require("mongoose");

const connectDB = async () => {
    await mongoose.connect(process.env.MONGO_URI, {
        dbName: "billflow",
        serverSelectionTimeoutMS: 10000
    });

    console.log(
        `MongoDB Connected: ${mongoose.connection.name}`
    );
};

module.exports = connectDB;