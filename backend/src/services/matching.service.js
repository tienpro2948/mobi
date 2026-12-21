const Property = require('../models/Property');
const { scopeFor } = require('./access.service');

// Mỗi tiêu chí của khách là một điều kiện. Căn khớp càng nhiều tiêu chí thì điểm càng cao.
function buildCriteria(customer) {
  const criteria = [];

  if (customer.budgetMin > 0 || customer.budgetMax > 0) {
    criteria.push({
      label: 'Trong ngân sách',
      test: (p) =>
        (!customer.budgetMin || p.price >= customer.budgetMin) &&
        (!customer.budgetMax || p.price <= customer.budgetMax),
    });
  }
  if (customer.districts && customer.districts.length > 0) {
    const wanted = customer.districts.map((d) => d.toLowerCase());
    criteria.push({
      label: 'Đúng khu vực mong muốn',
      test: (p) => wanted.includes(String(p.district).toLowerCase()),
    });
  }
  if (customer.types && customer.types.length > 0) {
    criteria.push({
      label: 'Đúng loại hình',
      test: (p) => customer.types.includes(p.type),
    });
  }
  if (customer.bedrooms > 0) {
    criteria.push({
      label: 'Đủ số phòng ngủ',
      test: (p) => p.bedrooms >= customer.bedrooms,
    });
  }
  return criteria;
}

async function matchProperties(customer, user) {
  const criteria = buildCriteria(customer);
  if (criteria.length === 0) return { criteriaCount: 0, matches: [] };

  const candidates = await Property.find({ deleted: false, status: 'available', ...scopeFor(user) })
    .select('code title type district price bedrooms status')
    .lean();

  const matches = candidates
    .map((property) => {
      const reasons = criteria.filter((c) => c.test(property)).map((c) => c.label);
      return { property, score: reasons.length, reasons };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.property.price - b.property.price)
    .slice(0, 10);

  return { criteriaCount: criteria.length, matches };
}

module.exports = { matchProperties };