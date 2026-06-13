 const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/messages/:listingId — Conversation sur une annonce
router.get('/:listingId', auth, async (req, res) => {
  try {
    const messages = await prisma.message.findMany({
      where: {
        listingId: req.params.listingId,
        OR: [
          { senderId:   req.user.id },
          { receiverId: req.user.id }
        ]
      },
      orderBy: { createdAt: 'asc' },
      include: {
        sender:   { select: { id: true, name: true, avatarUrl: true } },
        receiver: { select: { id: true, name: true, avatarUrl: true } }
      }
    });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/messages/:listingId — Envoyer un message
router.post('/:listingId', auth, async (req, res) => {
  const { content, receiverId } = req.body;
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.listingId }
    });
    if (!listing) return res.status(404).json({ error: 'Annonce introuvable' });
    if (req.user.id === receiverId)
      return res.status(400).json({ error: 'Vous ne pouvez pas vous envoyer un message' });

    const message = await prisma.message.create({
      data: {
        senderId:   req.user.id,
        receiverId,
        listingId:  req.params.listingId,
        content
      },
      include: {
        sender:   { select: { id: true, name: true, avatarUrl: true } },
        receiver: { select: { id: true, name: true, avatarUrl: true } }
      }
    });
    res.status(201).json(message);
  } catch (err) {
    res.status(400).json({ error: 'Données invalides' });
  }
});

// PATCH /api/messages/:listingId/read — Marquer les messages comme lus
router.patch('/:listingId/read', auth, async (req, res) => {
  try {
    await prisma.message.updateMany({
      where: {
        listingId:  req.params.listingId,
        receiverId: req.user.id,
        readAt:     null
      },
      data: { readAt: new Date() }
    });
    res.json({ message: 'Messages marqués comme lus' });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
