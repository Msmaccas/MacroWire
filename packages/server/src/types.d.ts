// Minimal ambient declaration for the express module.  This prevents the
// TypeScript compiler from failing when the @types/express package is not
// available.  The actual types are not needed for this demonstration.
declare module 'express';