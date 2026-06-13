const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/listings — Toutes les annonces (avec filtres optionnels)
router.get('/', async (req, res) => {
  const { type, city, minPrice, maxPrice } = req.query;

  const where = { isActive: true };
  if (type)     where.type = type;
  if (city)     where.city = { contains: city, mode: 'insensitive' };
  if (minPrice) where.price = { ...where.price, gte: parseFloat(minPrice) };
  if (maxPrice) where.price = { ...where.price, lte: parseFloat(maxPrice) };

  try {
    const listings = await prisma.listing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        media: { orderBy: { position: 'asc' } },
        user: { select: { id: true, name: true, avatarUrl: true } }
      }
    });
    res.json(listings);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /api/listings/:id — Détail d'une annonce
router.get('/:id', async (req, res) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id },
      include: {
        media: { orderBy: { position: 'asc' } },
        user: { select: { id: true, name: true, avatarUrl: true } }
      }
    });
    if (!listing) return res.status(404).json({ error: 'Annonce introuvable' });
    res.json(listing);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/listings — Créer une annonce (protégé)
router.post('/', auth, async (req, res) => {
  const { title, description, price, type, city, surfaceM2, rooms } = req.body;
  try {
    const listing = await prisma.listing.create({
      data: {
        title,
        description,
        price,
        type,
        city,
        surfaceM2: surfaceM2 ? parseInt(surfaceM2) : null,
        rooms:     rooms     ? parseInt(rooms)     : null,
        userId:    req.user.id
      }
    });
    res.status(201).json(listing);
  } catch (err) {
    res.status(400).json({ error: 'Données invalides' });
  }
});

// PUT /api/listings/:id — Modifier une annonce (protégé)
router.put('/:id', auth, async (req, res) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id }
    });
    if (!listing) return res.status(404).json({ error: 'Annonce introuvable' });
    if (listing.userId !== req.user.id)
      return res.status(403).json({ error: 'Non autorisé' });

    const updated = await prisma.listing.update({
      where: { id: req.params.id },
      data:  req.body
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: 'Données invalides' });
  }
});

// DELETE /api/listings/:id — Supprimer une annonce (protégé)
router.delete('/:id', auth, async (req, res) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id }
    });
    if (!listing) return res.status(404).json({ error: 'Annonce introuvable' });
    if (listing.userId !== req.user.id)
      return res.status(403).json({ error: 'Non autorisé' });

    await prisma.listing.delete({ where: { id: req.params.id } });
    res.json({ message: 'Annonce supprimée' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router; 
