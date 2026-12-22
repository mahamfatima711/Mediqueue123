// Parses ?page & ?limit into a safe window for paged repository queries.
module.exports = (query, defaults = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaults.limit || 10));
  return { page, limit, skip: (page - 1) * limit };
};
