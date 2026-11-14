import { HttpError } from 'http-errors';

// Central error handler middleware
export default function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // Set default status code
  const statusCode = err.status || 500;

  // Prepare error response
  const errorResponse = {
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  };

  res.status(statusCode).json(errorResponse);
}


