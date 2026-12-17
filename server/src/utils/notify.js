// Pushes a real-time update to the business, assigned auditor and admins.
export function notify(io, audit) {
  const id = (x) => x && String(x._id ?? x);
  const payload = { id: String(audit._id), status: audit.status, title: audit.title };
  io.to('admins').to(`user:${id(audit.business)}`).emit('audit:update', payload);
  if (audit.auditor) io.to(`user:${id(audit.auditor)}`).emit('audit:update', payload);
}
