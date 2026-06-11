const prisma=
require('../prisma/client')

exports.create=
async(req,res)=>{

const {

categoryId,

limit,

month,

year

}=req.body

const budget=

await prisma.budget.create({

data:{

categoryId,

limit,

month,

year,

userId:req.user.id

}

})

res.status(201)
.json(budget)

}

exports.progress=
async(req,res)=>{

const budgets=
await prisma.budget.findMany({

where:{
userId:req.user.id
},

include:{
category:true
}

})

res.json(budgets)

}