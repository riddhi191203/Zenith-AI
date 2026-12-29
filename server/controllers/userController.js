import sql from "../configs/db.js";


export const getUserCreations = async (req, res)=>{
    try {
        const userId = req.userId

       const creations = await sql`SELECT * FROM creations WHERE user_id = ${userId} ORDER BY created_at DESC`;

        res.json({ success: true, creations });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
}

export const getPublishedCreations = async (req, res)=>{
    try {

       const creations = await sql`
       SELECT * FROM creations WHERE publish = true ORDER BY created_at DESC`;

        res.json({ success: true, creations });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
}

export const toggleLikeCreation = async (req, res)=>{
    try {

        const userId = req.userId
        const {id} = req.body

        const [creation] = await sql`SELECT * FROM creations WHERE id = ${id}`

        if(!creation){
            return res.json({ success: false, message: "Creation not found" })
        }

        const currentLikes = creation.likes;
        const userIdStr = userId.toString();
        let updatedLikes;
        let message;

        if(currentLikes.includes(userIdStr)){
            updatedLikes = currentLikes.filter((user)=>user !== userIdStr);
            message = 'Creation Unliked'
        }else{
            updatedLikes = [...currentLikes, userIdStr]
            message = 'Creation Liked'
        }

        const formattedArray = `{${updatedLikes.join(',')}}`

       await sql`UPDATE creations SET likes = ${formattedArray}::text[] WHERE id = ${id}`;

        res.json({ success: true, message });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
}


export const savePost = async (req, res) => {
    try {
        const title = req.body.title?.trim()
        const article = req.body.article?.trim()
        const coverUrl = req.body.coverUrl || null
        const publish = req.body.publish === true

        if (!title || !article) {
            return res.status(400).json({ success: false, message: "A title and an article are required" })
        }

        // Only images we generated, so nobody can publish an arbitrary link.
        const ownImages = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`
        if (coverUrl && !String(coverUrl).startsWith(ownImages)) {
            return res.status(400).json({ success: false, message: "Invalid cover image" })
        }

        await sql`ALTER TABLE creations ADD COLUMN IF NOT EXISTS cover_url TEXT`

        await sql`
            INSERT INTO creations (user_id, prompt, content, type, publish, cover_url)
            VALUES (${req.userId}, ${title}, ${article}, 'post', ${publish}, ${coverUrl})
        `

        res.json({ success: true, message: publish ? "Post published" : "Post saved" })
    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: error.message })
    }
}
