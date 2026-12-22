const bcrypt = require('bcrypt');

const {
    sequelize,
    User,
    Invitation,
    AuthAuditLog
} = require("../models");

const ACCOUNT_STATUS = require("../constants/account-status");

const INVITATION_STATUS = require("../constants/invitation-status");

const { hashToken } = require("../utils/token.util");
const INVITATION_TYPE = require('../constants/invitation-type');

const createError = (message, statusCode , code ) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.code = code;
    return error;
};

const activateAccount = async({ token , password }) => {
    const tokenHash = hashToken(token);

    const now = new Date();

    return sequelize.transaction(async (transaction) => {

        const invitation = await Invitation.findOne({
            where: {
                tokenHash,
            },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!invitation || invitation.status !== INVITATION_STATUS.PENDING) {
            throw createError("Invalid or expired invitation token", 400, "INVALID_INVITATION_TOKEN");
        }

        if(new Date(invitation.expiresAt) <= now) {
            invitation.status = INVITATION_STATUS.EXPIRED;

            await invitation.save({ transaction });

            return { expired: true };
        }

        if( invitation.invitationType !== INVITATION_TYPE.ACCOUNT_ACTIVATION){
            throw createError(
                "This invitation type is not supported yet",
                409,
                "UNSUPPORTED_INVITATION_TYPE"
            )
        }

        const user = await User.findByPk(
            invitation.userId,
            {
                transaction,
                lock: transaction.LOCK.UPDATE
            }
        );

        if(!user){
            throw createError(
                "Associated user account was not found",
                404,
                "USER_NOT_FOUND"
            )
        }

        if(user.accountStatus !== ACCOUNT_STATUS.PENDING_ACTIVATION || user.passwordHash !== null){
            throw createError(
                "This account cannot be activated",
                409,
                "ACCOUNT_NOT_ELIGIBLE_FOR_ACTIVATION"
            )
        }

        const passwordHash = await bcrypt.hash(password, 12);

        user.passwordHash = passwordHash;

        user.accountStatus = ACCOUNT_STATUS.ACTIVE;

        user.emailVerifiedAt = now;

        await user.save({ transaction });

        invitation.status = INVITATION_STATUS.ACCEPTED;

        invitation.acceptedAt = now ;

        await invitation.save({ transaction });

        await AuthAuditLog.create(
            {
                actorUserId: user.id,
                targetUserId: user.id,
                action: "ACCOUNT_ACTIVATED",
                metadata: {
                    invitationId: invitation.id,
                    invitationType: invitation.invitationType,
                    source: "invitation_activation"
                },
                createdAt : now
            },
            { transaction }
        )

        return {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            accountStatus: user.accountStatus,
            emailVerifiedAt: user.emailVerifiedAt
        }
    }).then(result => {
        if(result.expired){
            throw createError(
                "Invitation or expired invitation",
                400,
                "INVALID_OR_EXPIRED_INVITATION"
            );
        }

        return result;
    })
}

module.exports = {
    activateAccount
}