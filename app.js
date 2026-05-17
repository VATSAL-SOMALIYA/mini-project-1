const express = require("express");
const app = express();
const path = require("path");
const userModel = require("./models/user");
const postModel = require("./models/post");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");

app.get("/", (req, res) => {
  res.render("index");
});

app.get('/login',(req, res) => {
  res.render('login');
})

app.post('/login',async (req, res) => {
  let {username, password} = req.body;
  
  let user = await userModel.findOne({ username});

  if(!user) {
    return res.redirect('/');
  }
  let result = await bcrypt.compare(password, user.password);
  if(result) {
    let token = jwt.sign({username: username, userid: user._id}, "shhhh");
    res.cookie('token', token);
    res.redirect('/profile');
  } else {
    return res.redirect('/login');
  }
})

app.get("/logout", (req, res) => {
  res.cookie("token", "", { expires: new Date(0) });
  res.redirect("/login");
});

app.get('/profile', isLoggedIn, async(req, res) => {
  const posts = await postModel.find().populate('user');

  res.render('profile', {posts, user: req. user});
})


app.post("/register", async (req, res) => {
  const { name, username, age, email, password } = req.body;
  let existingUser = await userModel.findOne({ email: email });
  if (existingUser !== null) {
    res.redirect("/login");
  }

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);

  const user = await userModel.create({
    name,
    username,
    age,
    email,
    password: hash,
  });

  let token = jwt.sign({ email: email, userid: user._id }, "shhhh");
  res.cookie("token", token);
  res.redirect("/login");
});

app.post('/create-post', isLoggedIn, async(req, res) => {
  let user = await userModel.findOne({username: req.user.username});
  let post = await postModel.create({
    user: user._id,
    content: req.body.content,
  });

  user.posts.push(post._id);
  await user.save();
  res.redirect('/profile');
})

app.get('/like/:id', isLoggedIn, async(req, res) => {
  let post = await postModel.findById(req.params.id);

  if(post.likes.includes(req.user.userid)) {
    post.likes = post.likes.filter((id) => id.toString() !== req.user.userid);
    await post.save();
    return res.redirect('/profile');
  }
  post.likes.push(req.user.userid);
  await post.save();
  res.redirect('/profile');
})

app.get('/edit/:id', isLoggedIn, async(req, res) => {
  let post = await postModel.findById(req.params.id);
  res.render('edit', { post });
})

app.post('/update/:id', isLoggedIn, async(req, res) => {
  let post = await postModel.findById(req.params.id);

  post.content = req.body.content
  await post.save();
  res.redirect('/profile');
})

function isLoggedIn(req, res, next) {
  const token = req.cookies.token;

  if(!token) {
    return res.redirect('/login');
  }
  let data = jwt.verify(token, "shhhh");
  req.user = data;
  next();
}
app.listen(3000);
