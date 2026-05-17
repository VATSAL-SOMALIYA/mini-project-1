const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/mini1');

const userSchema = new mongoose.Schema({
    name: String, 
    username: String, 
    Age: Number,
    email: String,
    password: String,
    posts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'post'
    }]
})

const user = mongoose.model('user', userSchema);
module.exports = user;