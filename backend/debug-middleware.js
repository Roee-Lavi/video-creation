module.exports = (req, res, next) => {
  console.log('=== Incoming Request ===');
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  console.log('Headers:', req.headers);
  console.log('Body:', JSON.stringify(req.body, null, 2));
  console.log('========================');

  const originalSend = res.send;
  res.send = function (data) {
    console.log('=== Response ===');
    console.log('Status:', res.statusCode);
    console.log('Body:', data);
    console.log('================');
    originalSend.call(this, data);
  };

  next();
};