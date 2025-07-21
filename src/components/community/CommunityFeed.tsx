import React, { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { MoreHorizontal, MessageSquare, ThumbsUp, Flag, Send } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Post, Comment } from "./types";
import { renderTierBadge } from "./utils.tsx";
import { useUserProfile } from "@/components/user/hooks/useUserProfile";

interface CommunityFeedProps {
  posts: Post[];
  onAddPost: (content: string) => void;
  onLikePost: (postId: number) => void;
  onAddComment: (postId: number, content: string) => void;
  onLikeComment: (postId: number, commentId: number) => void;
  onReplyToComment: (postId: number, commentId: number, content: string) => void;
  onReportPost: (postId: number) => void;
  userInitials?: string;
}

export const CommunityFeed: React.FC<CommunityFeedProps> = ({
  posts,
  onAddPost,
  onLikePost,
  onAddComment,
  onLikeComment,
  onReplyToComment,
  onReportPost,
  userInitials = "MF"
}) => {
  const { toast } = useToast();
  const { userData } = useUserProfile();
  const [newPost, setNewPost] = useState("");
  const [commentInputs, setCommentInputs] = useState<{ [key: number]: string }>({});
  const [replyInputs, setReplyInputs] = useState<{ [key: string]: string }>({});
  const [expandedComments, setExpandedComments] = useState<{ [key: number]: boolean }>({});

  const handleAddPost = () => {
    if (newPost.trim()) {
      onAddPost(newPost);
      setNewPost("");
    }
  };

  const handleLikePost = (postId: number) => {
    onLikePost(postId);
  };

  const handleAddComment = (postId: number) => {
    if (commentInputs[postId]?.trim()) {
      onAddComment(postId, commentInputs[postId]);
      setCommentInputs(prev => ({ ...prev, [postId]: "" }));
    }
  };

  const handleLikeComment = (postId: number, commentId: number) => {
    onLikeComment(postId, commentId);
  };

  const handleReplyToComment = (postId: number, commentId: number) => {
    const replyContent = replyInputs[`${postId}-${commentId}`];
    if (replyContent?.trim()) {
      onReplyToComment(postId, commentId, replyContent);
      setReplyInputs(prev => ({ ...prev, [`${postId}-${commentId}`]: "" }));
    }
  };

  const handleCommentInputChange = (postId: number, content: string) => {
    setCommentInputs(prev => ({ ...prev, [postId]: content }));
  };

  const handleReplyInputChange = (postId: number, commentId: number, content: string) => {
    setReplyInputs(prev => ({ ...prev, [`${postId}-${commentId}`]: content }));
  };

  const toggleExpandComments = (postId: number) => {
    setExpandedComments(prev => ({ ...prev, [postId]: !prev[postId] }));
  };

  const toggleReplyInput = (postId: number, commentId: number) => {
    setReplyInputs(prev => ({
      ...prev,
      [`${postId}-${commentId}`]: prev[`${postId}-${commentId}`] ? "" : ""
    }));
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-x-hidden">
      <Card className="p-3 sm:p-4 w-full overflow-hidden">
        <div className="space-y-3 sm:space-y-4">
          <div className="flex items-start gap-2 sm:gap-3">
            <Avatar className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0">
              <AvatarFallback className="text-xs sm:text-sm">{userInitials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <Textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="O que você está pensando?"
                className="mb-2 min-h-[60px] sm:min-h-[80px] text-sm sm:text-base resize-none"
              />
              <div className="flex justify-end">
                <Button 
                  onClick={handleAddPost}
                  disabled={!newPost.trim()}
                  className="min-h-[44px] px-4 sm:px-6"
                >
                  Publicar
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {posts.map((post) => (
        <Card key={post.id} className="p-3 sm:p-4 w-full overflow-hidden">
          <div className="flex items-start gap-2 sm:gap-3">
            <Avatar className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0">
              <AvatarFallback className="text-xs sm:text-sm">
                {post.author.name.split(' ').map(part => part[0]).join('').toUpperCase().substring(0, 2)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
                    <span className="font-semibold text-sm sm:text-base truncate">{post.author.name}</span>
                    {renderTierBadge(post.author.tier)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(post.date), 'PPp')}
                  </p>
                </div>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onReportPost(post.id)}>
                      <Flag className="h-4 w-4 mr-2" />
                      Reportar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              <p className="mt-2 whitespace-pre-wrap text-sm sm:text-base break-words">{post.content}</p>
              
              <div className="flex items-center gap-2 sm:gap-4 mt-3 sm:mt-4">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-muted-foreground flex items-center gap-1 min-h-[44px] px-2 sm:px-3"
                  onClick={() => handleLikePost(post.id)}
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span className="text-xs sm:text-sm">{post.likes > 0 ? post.likes : ''}</span>
                </Button>
                
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-muted-foreground flex items-center gap-1 min-h-[44px] px-2 sm:px-3"
                  onClick={() => toggleExpandComments(post.id)}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span className="text-xs sm:text-sm">{post.comments && post.comments.length > 0 ? post.comments.length : ''}</span>
                </Button>
              </div>
              
              {expandedComments[post.id] && (
                <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
                  <Separator />
                  
                  {post.comments && post.comments.length > 0 && (
                    <div className="space-y-3 sm:space-y-4">
                      {post.comments.map((comment) => (
                        <div key={comment.id} className="flex gap-2">
                          <Avatar className="h-6 w-6 flex-shrink-0">
                            <AvatarFallback className="text-xs">
                              {comment.author.name.split(' ').map(part => part[0]).join('').toUpperCase().substring(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="bg-muted p-2 sm:p-3 rounded-md">
                              <div className="flex justify-between items-start gap-2">
                                <div className="flex items-center gap-1 sm:gap-2 flex-wrap min-w-0 flex-1">
                                  <span className="font-semibold text-xs sm:text-sm truncate">{comment.author.name}</span>
                                  {renderTierBadge(comment.author.tier, "xs")}
                                </div>
                                <span className="text-xs text-muted-foreground flex-shrink-0">
                                  {format(new Date(comment.date), 'Pp')}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm mt-1 break-words">{comment.content}</p>
                            </div>
                            
                            <div className="flex items-center gap-2 mt-1 ml-1">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-8 px-1 text-xs text-muted-foreground min-h-[44px] sm:min-h-[32px]"
                                onClick={() => handleLikeComment(post.id, comment.id)}
                              >
                                <ThumbsUp className="h-3 w-3 mr-1" />
                                <span>{comment.likes > 0 ? comment.likes : ''}</span>
                              </Button>
                              
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-8 px-1 text-xs text-muted-foreground min-h-[44px] sm:min-h-[32px]"
                                onClick={() => toggleReplyInput(post.id, comment.id)}
                              >
                                Responder
                              </Button>
                            </div>
                            
                            {replyInputs[`${post.id}-${comment.id}`] && (
                              <div className="mt-2 flex items-end gap-2">
                                <Textarea
                                  value={replyInputs[`${post.id}-${comment.id}`]}
                                  onChange={(e) => handleReplyInputChange(post.id, comment.id, e.target.value)}
                                  placeholder="Escreva uma resposta..."
                                  className="min-h-[60px] text-xs sm:text-sm resize-none"
                                />
                                <Button 
                                  size="icon" 
                                  className="h-10 w-10 flex-shrink-0"
                                  onClick={() => handleReplyToComment(post.id, comment.id)}
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                            
                            {comment.replies && comment.replies.length > 0 && (
                              <div className="ml-2 sm:ml-4 mt-2 space-y-2">
                                {comment.replies.map((reply) => (
                                  <div key={reply.id} className="flex gap-2">
                                    <Avatar className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0">
                                      <AvatarFallback className="text-[10px]">
                                        {reply.author.name.split(' ').map(part => part[0]).join('').toUpperCase().substring(0, 2)}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                      <div className="bg-muted p-2 rounded-md">
                                        <div className="flex justify-between items-start gap-2">
                                          <div className="flex items-center gap-1 min-w-0 flex-1">
                                            <span className="font-semibold text-xs truncate">{reply.author.name}</span>
                                            {renderTierBadge(reply.author.tier, "xs")}
                                          </div>
                                          <span className="text-xs text-muted-foreground flex-shrink-0">
                                            {format(new Date(reply.date), 'Pp')}
                                          </span>
                                        </div>
                                        <p className="text-xs mt-1 break-words">{reply.content}</p>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex gap-2 mt-2">
                    <Avatar className="h-6 w-6 flex-shrink-0">
                      <AvatarFallback className="text-xs">{userInitials}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 flex gap-2 min-w-0">
                      <Textarea
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => handleCommentInputChange(post.id, e.target.value)}
                        placeholder="Escreva um comentário..."
                        className="min-h-[60px] text-xs sm:text-sm resize-none"
                      />
                      <Button 
                        size="icon" 
                        className="h-10 w-10 flex-shrink-0"
                        onClick={() => handleAddComment(post.id)}
                        disabled={!commentInputs[post.id]?.trim()}
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
