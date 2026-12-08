import mongoose,{Schema} from "mongoose"
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2"
const videoSchema=new Schema({
  title:{type:String,required:true,trim:true,index:true},
  description:{type:String,required:true,trim:true},
  thumbnail:{type:String,required:true},//url
  videoFile:{type:String,required:true},//url
  views:{type:Number,default:0},
  duration:{type:Number,required:true},//in seconds
  isPublic:{type:Boolean,default:true},
  likes:[{type:Schema.Types.ObjectId,ref:"User"}],
  dislikes:[{type:Schema.Types.ObjectId,ref:"User"}],
  comments:[{type:Schema.Types.ObjectId,ref:"Comment"}],
  uploadedBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
},{timestamps:true})

videdoSchema.plugin(mongooseAggregatePaginate)

export const Video=mongoose.model("Video",videoSchema)