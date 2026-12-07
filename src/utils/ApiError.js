class ApiError extends Error {
  constructor(statusCode, message,errors=[],statck="") {
    super(message);
    this.statusCode = statusCode;
    this.data=null;
    this.errors=errors;
    this.message=message;
  if(statck) {
    this.stack=statck;
  }else{
    Error.captureStackTrace(this,this.constructor);
  }}}
  export default ApiError;