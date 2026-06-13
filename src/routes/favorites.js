const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/favorites — Mes annonces sauvegardées
router.get('/', auth, async (req, res) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        listing: {
          include: {
            media: { orderBy: { position: 'asc' } },
            user:  { select: { id: true, name: true, avatarUrl: true } }
          }
        }
      }
    });
    res.json(favorites.map(f => f.listing));
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/favorites/:listingId — Ajouter aux favoris
router.post('/:listingId', auth, async (req, res) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.listingId }
    });
    if (!listing) return res.status(404).json({ error: 'Annonce introuvable' });

    const favorite = await prisma.favorite.create({
      data: {
        userId:    req.user.id,
        listingId: req.params.listingId
      }
    });
    res.status(201).json({ message: 'Ajouté aux favoris', favorite });
  } catch (err) {
    res.status(400).json({ error: 'Déjà dans les favoris' });
  }
});

// DELETE /api/favorites/:listingId — Retirer des favoris
router.delete('/:listingId', auth, async (req, res) => {
  try {
    await prisma.favorite.delete({
      where: {
        userId_listingId: {
          userId:    req.user.id,
          listingId: req.params.listingId
        }
      }
    });
    res.json({ message: 'Retiré des favoris' });
  } catch (err) {
    res.status(404).json({ error: 'Favori introuvable' });
  }
});

module.exports = router;
