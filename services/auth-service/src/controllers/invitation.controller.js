const invitationService = require("../services/invitation.service");

const activateAccount = async( req, res, next ) => {
    try{
        const { token , password } = req.validated.body;

        const user = await invitationService.activateAccount({
            token,
            password
        })

        return res.status(200).json({
            success: true,
            message: "Account activated successfully",
            data: {
                user
            }
        });
    }catch(error){
        next(error);
    }
};

module.exports = {
    activateAccount
}