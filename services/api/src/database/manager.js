import { Sequelize } from 'sequelize';
import config from './config.js';

// Models
import PostModel from './models/post.js';
import CommentModel from './models/comment.js';
import ReactionModel from './models/reaction.js';
import ReplyModel from './models/reply.js';
import ReplyReactionModel from './models/replyReaction.js';
import UserModel from './models/user.js';
import RoleModel from './models/role.js';
import ShareModel from './models/share.js';
import BusinessProfileModel from './models/businessProfile.js';
import RefreshTokenModel from './models/refreshToken.js';
import UserTokenModel from './models/userToken.js';
import ContactModel from './models/contact.js';
import ContactRequestModel from './models/contactRequest.js';
import CommunityModel from './models/community.js';
import CommunityRequestModel from './models/communityRequest.js';
import CommunityInvitationModel from './models/communityInvitation.js';
import CommunityAdminModel from './models/communityAdmin.js';
import CommunityMemberModel from './models/communityMember.js';
import CommunityMembershipHistoryModel from './models/communityMembershipHistory.js';
import ModerationActionModel from './models/moderationAction.js';
import ConsultoriaModel from './models/consultoria.js';
import SubscriptionPlanModel from './models/subscriptionPlan.js';
import UserSubscriptionModel from './models/userSubscription.js';
import PaymentModel from './models/payment.js';
import PaymentProofModel from './models/paymentProof.js';
import ProcessedWebhookModel from './models/processedWebhook.js';
import AdPaymentModel from './models/adPayment.js';
import AdModel from './models/ad.js';
import AdDailyStatModel from './models/adDailyStat.js';

class DatabaseManager {
    constructor() {
        const env = process.env.NODE_ENV || 'development';
        const dbConfig = config[env];
        if (!dbConfig) {
            console.error('❌ Error: No se encontró configuración para el entorno:', env);
            console.error('📋 Entornos disponibles:', Object.keys(config));
            throw new Error(`Database configuration not found for environment: ${env}`);
        }
        
        this.sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);
        this.models = {};
        this.initializeModels();
        this.setupAssociations();
    }

    initializeModels() {
        this.models.User = UserModel(this.sequelize, Sequelize.DataTypes);
        this.models.Role = RoleModel(this.sequelize, Sequelize.DataTypes);
        this.models.Post = PostModel(this.sequelize);
        this.models.Comment = CommentModel(this.sequelize);
        this.models.Reaction = ReactionModel(this.sequelize);
        this.models.Reply = ReplyModel(this.sequelize);
        this.models.ReplyReaction = ReplyReactionModel(this.sequelize);
        this.models.Share = ShareModel(this.sequelize);
        this.models.BusinessProfile = BusinessProfileModel(this.sequelize);
        this.models.RefreshToken = RefreshTokenModel(this.sequelize, Sequelize.DataTypes);
        this.models.UserToken = UserTokenModel(this.sequelize, Sequelize.DataTypes);
        this.models.Contact = ContactModel(this.sequelize, Sequelize.DataTypes);
        this.models.ContactRequest = ContactRequestModel(this.sequelize, Sequelize.DataTypes);
        this.models.Community = CommunityModel(this.sequelize, Sequelize.DataTypes);
        this.models.CommunityRequest = CommunityRequestModel(this.sequelize, Sequelize.DataTypes);
        this.models.CommunityInvitation = CommunityInvitationModel(this.sequelize, Sequelize.DataTypes);
        this.models.CommunityAdmin = CommunityAdminModel(this.sequelize, Sequelize.DataTypes);
        this.models.CommunityMember = CommunityMemberModel(this.sequelize, Sequelize.DataTypes);
        this.models.CommunityMembershipHistory = CommunityMembershipHistoryModel(this.sequelize);
        this.models.ModerationAction = ModerationActionModel(this.sequelize);
        this.models.Consultoria = ConsultoriaModel(this.sequelize);
        this.models.SubscriptionPlan = SubscriptionPlanModel(this.sequelize);
        this.models.UserSubscription = UserSubscriptionModel(this.sequelize);
        this.models.Payment = PaymentModel(this.sequelize);
        this.models.PaymentProof = PaymentProofModel(this.sequelize);
        this.models.ProcessedWebhook = ProcessedWebhookModel(this.sequelize);
        this.models.AdPayment = AdPaymentModel(this.sequelize);
        this.models.Ad = AdModel(this.sequelize);
        this.models.AdDailyStat = AdDailyStatModel(this.sequelize);
    }

    setupAssociations() {
        const { 
            User, Role, Post, Comment, Reaction, Reply, ReplyReaction, Share, 
            BusinessProfile, RefreshToken, UserToken, Contact, ContactRequest,
            Community, CommunityRequest, CommunityInvitation, CommunityAdmin, CommunityMember, CommunityMembershipHistory,
            ModerationAction, Consultoria, SubscriptionPlan, UserSubscription, Payment, PaymentProof, ProcessedWebhook, AdPayment
        } = this.models;

        // User-Role associations
        User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
        Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });

        // User-BusinessProfile associations
        User.hasOne(BusinessProfile, { foreignKey: 'userId', as: 'businessProfile' });
        BusinessProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });

        // Post associations
        Post.belongsTo(User, { foreignKey: 'userId', as: 'author' });
        Post.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
        Post.hasMany(Comment, { foreignKey: 'postId', as: 'comments' });
        Post.hasMany(Reaction, { foreignKey: 'postId', as: 'reactions' });
        User.hasMany(Post, { foreignKey: 'userId', as: 'posts' });
        Community.hasMany(Post, { foreignKey: 'communityId', as: 'posts' });

        // Comment associations
        Comment.belongsTo(Post, { foreignKey: 'postId', as: 'post' });
        Comment.belongsTo(Share, { foreignKey: 'shareId', as: 'share' });
        Comment.belongsTo(User, { foreignKey: 'userId', as: 'author' });
        Comment.hasMany(Reply, { foreignKey: 'commentId', as: 'replies' });
        Comment.hasMany(Reaction, { foreignKey: 'commentId', as: 'reactions' });
        User.hasMany(Comment, { foreignKey: 'userId', as: 'comments' });
        Share.hasMany(Comment, { foreignKey: 'shareId', as: 'comments' });

        // Reply associations
        Reply.belongsTo(Comment, { foreignKey: 'commentId', as: 'comment' });
        Reply.belongsTo(User, { foreignKey: 'userId', as: 'author' });
        Reply.hasMany(ReplyReaction, { foreignKey: 'replyId', as: 'reactions' });
        User.hasMany(Reply, { foreignKey: 'userId', as: 'replies' });

        // Reaction associations
        Reaction.belongsTo(Post, { foreignKey: 'postId', as: 'post' });
        Reaction.belongsTo(Comment, { foreignKey: 'commentId', as: 'comment' });
        Reaction.belongsTo(Reply, { foreignKey: 'replyId', as: 'reply' });
        Reaction.belongsTo(Share, { foreignKey: 'shareId', as: 'share' });
        Reaction.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        User.hasMany(Reaction, { foreignKey: 'userId', as: 'reactions' });

        // ReplyReaction associations
        ReplyReaction.belongsTo(Reply, { foreignKey: 'replyId', as: 'reply' });
        ReplyReaction.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        User.hasMany(ReplyReaction, { foreignKey: 'userId', as: 'replyReactions' });

        // Share associations
        Share.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        Share.belongsTo(Post, { foreignKey: 'postId', as: 'post' });
        Share.belongsTo(Reply, { foreignKey: 'replyId', as: 'reply' });
        Share.hasMany(Reaction, { foreignKey: 'shareId', as: 'reactions' });
        User.hasMany(Share, { foreignKey: 'userId', as: 'shares' });
        Post.hasMany(Share, { foreignKey: 'postId', as: 'shares' });
        Reply.hasMany(Share, { foreignKey: 'replyId', as: 'shares' });

        // RefreshToken associations
        RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        User.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens' });

        // UserToken associations
        UserToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        User.hasMany(UserToken, { foreignKey: 'userId', as: 'userTokens' });

        // Contact associations
        Contact.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        Contact.belongsTo(User, { foreignKey: 'contactId', as: 'contact' });

        // ContactRequest associations
        ContactRequest.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
        ContactRequest.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });
        User.hasMany(ContactRequest, { foreignKey: 'senderId', as: 'sentRequests' });
        User.hasMany(ContactRequest, { foreignKey: 'receiverId', as: 'receivedRequests' });

        // Community associations
        Community.belongsTo(User, { foreignKey: 'creatorId', as: 'creator' });
        User.hasMany(Community, { foreignKey: 'creatorId', as: 'communities' });

        // CommunityRequest associations
        CommunityRequest.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
        CommunityRequest.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        Community.hasMany(CommunityRequest, { foreignKey: 'communityId', as: 'requests' });
        User.hasMany(CommunityRequest, { foreignKey: 'userId', as: 'communityRequests' });

        // CommunityInvitation associations
        CommunityInvitation.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
        Community.hasMany(CommunityInvitation, { foreignKey: 'communityId', as: 'invitations' });

        // CommunityAdmin associations
        CommunityAdmin.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
        CommunityAdmin.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        CommunityAdmin.belongsTo(User, { foreignKey: 'invitedBy', as: 'inviter' });
        Community.hasMany(CommunityAdmin, { foreignKey: 'communityId', as: 'admins' });
        User.hasMany(CommunityAdmin, { foreignKey: 'userId', as: 'adminRoles' });

        // CommunityMember associations
        CommunityMember.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
        CommunityMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        Community.hasMany(CommunityMember, { foreignKey: 'communityId', as: 'members' });
        User.hasMany(CommunityMember, { foreignKey: 'userId', as: 'memberships' });

        // CommunityMembershipHistory associations
        CommunityMembershipHistory.belongsTo(Community, { foreignKey: 'communityId', as: 'community' });
        CommunityMembershipHistory.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        CommunityMembershipHistory.belongsTo(User, { foreignKey: 'removedBy', as: 'remover' });
        Community.hasMany(CommunityMembershipHistory, { foreignKey: 'communityId', as: 'membershipHistory' });
        User.hasMany(CommunityMembershipHistory, { foreignKey: 'userId', as: 'communityHistory' });

        // ModerationAction associations
        ModerationAction.belongsTo(User, { foreignKey: 'adminId', as: 'admin' });
        User.hasMany(ModerationAction, { foreignKey: 'adminId', as: 'moderationActions' });

        // Consultoria associations
        Consultoria.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        User.hasMany(Consultoria, { foreignKey: 'userId', as: 'consultorias' });

        // SubscriptionPlan associations
        SubscriptionPlan.hasMany(UserSubscription, { foreignKey: 'planId', as: 'subscriptions' });

        // UserSubscription associations
        UserSubscription.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        UserSubscription.belongsTo(SubscriptionPlan, { foreignKey: 'planId', as: 'plan' });
        User.hasMany(UserSubscription, { foreignKey: 'userId', as: 'subscriptions' });

        // Payment associations
        Payment.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        Payment.belongsTo(UserSubscription, { foreignKey: 'referenceId', as: 'subscription' });
        User.hasMany(Payment, { foreignKey: 'userId', as: 'payments' });
        UserSubscription.hasMany(Payment, { foreignKey: 'referenceId', as: 'payments' });

        // PaymentProof associations
        PaymentProof.belongsTo(Payment, { foreignKey: 'paymentId', as: 'payment' });
        PaymentProof.belongsTo(User, { foreignKey: 'reviewedBy', as: 'reviewer' });
        Payment.hasMany(PaymentProof, { foreignKey: 'paymentId', as: 'proofs' });

        // Anuncios (etapa 3)
        this.models.Ad.hasMany(this.models.AdDailyStat, { foreignKey: 'adId', as: 'dailyStats', onDelete: 'CASCADE' });
        this.models.AdDailyStat.belongsTo(this.models.Ad, { foreignKey: 'adId', as: 'ad' });

        // AdPayment associations
        AdPayment.belongsTo(User, { foreignKey: 'userId', as: 'user' });
        User.hasMany(AdPayment, { foreignKey: 'userId', as: 'adPayments' });
    }
}

export default new DatabaseManager();