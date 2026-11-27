function validateItem(body) {
  if (!body || typeof body.name !== 'string' || body.name.trim() === '') {
    return 'Resource name is required.';
  }
  if (body.name.trim().length > 100) {
    return 'Resource name must be 100 characters or fewer.';
  }
  if (body.category !== undefined && typeof body.category !== 'string') {
    return 'Category must be text.';
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    return 'Description must be text.';
  }
  if (typeof body.description === 'string' && body.description.length > 500) {
    return 'Description must be 500 characters or fewer.';
  }
  return null;
}

module.exports = { validateItem };
