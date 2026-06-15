const prisma =
    require('../prisma/client')

exports.get =
    async (req, res) => {

        const user =

            await prisma.user.findUnique({

                where: {
                    id: req.user.id
                },

                select: {

                    id: true,

                    name: true,

                    email: true,

                    currency: true

                }

            })

        res.json(user)

    }

exports.update =
    async (req, res) => {

        try {

            // Validate email format if provided
            if (req.body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.email)) {
              return res.status(400).json({
                message: 'Invalid email format'
              })
            }

            // Check if email already exists (for different user)
            if (req.body.email) {
              const existingUser = await prisma.user.findFirst({
                where: {
                  email: req.body.email,
                  id: { not: req.user.id }
                }
              })

              if (existingUser) {
                return res.status(409).json({
                  message: 'This email is already in use by another account'
                })
              }
            }

            const user =
                await prisma.user.update({
                    where: {
                        id: req.user.id
                    },
                    data: req.body
                })

            console.log(`[Profile] Updated user ${req.user.id}:`, Object.keys(req.body))
            res.json(user)

        }

        catch (err) {
            console.error('[Profile.update] Error:', err.message)

            // Handle specific Prisma errors
            if (err.code === 'P2025') {
              return res.status(404).json({
                message: 'User not found'
              })
            }

            if (err.code === 'P2002') {
              return res.status(409).json({
                message: 'Email is already in use'
              })
            }

            res.status(500).json({
                message: 'Failed to update profile: ' + err.message
            })

        }

    }