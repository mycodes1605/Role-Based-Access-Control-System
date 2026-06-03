const { validationResult } = require('express-validator');

/** Express-validator error handler middleware */
module.exports = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(422).json({ message: 'Validation failed', errors: errors.array() });
    }
    next();
};
