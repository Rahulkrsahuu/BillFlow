const mongoose=require('mongoose');
const schema=new mongoose.Schema({storeId:{type:mongoose.Schema.Types.ObjectId,required:true},fiscalYear:{type:Number,required:true},sequence:{type:Number,default:0}});
schema.index({storeId:1,fiscalYear:1},{unique:true});module.exports=mongoose.model('InvoiceCounter',schema);
