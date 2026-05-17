exports.checkRole = (role) => {
  return (req, res, next) => {

    const userRole = req.headers.role;

    if (!userRole) {
      return res.status(403).send("Role not provided");
    }

    if (userRole !== role) {
      return res.status(403).send("Access denied");
    }

    next();

  };
};