const prisma=require('../prisma/client')

exports.create=async(req,res)=>{

try{

const {name,type}=req.body

const category=
await prisma.category.create({

data:{

name,

type,

userId:req.user.id

}

})

res.status(201).json(category)

}

catch(err){

res.status(500).json({
message:err.message
})

}

}

exports.getAll=async(req,res)=>{

const categories=

await prisma.category.findMany({

where:{

userId:req.user.id

}

})

res.json(categories)

}

exports.remove=async(req,res)=>{

try{

await prisma.transaction.updateMany({

where:{
categoryId:req.params.id
},

data:{
categoryId:null
}

})

await prisma.category.delete({

where:{
id:req.params.id
}

})

res.json({
message:"Deleted"
})

}

catch(err){

res.status(500).json({
message:err.message
})

}

}