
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
  userInitials = "US"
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
    <div className="space-y-6">
      <Card className="p-4">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Avatar className="h-10 w-10 relative">
              <AvatarFallback>{userInitials}</AvatarFallback>
              {userData?.emoji && (
                <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5 border border-border">
                  {userData.emoji}
                </div>
              )}
            </Avatar>
            <div className="flex-1">
              <Textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="O que você está pensando?"
                className="mb-2"
              />
              <div className="flex justify-end">
                <Button 
                  onClick={handleAddPost}
                  disabled={!newPost.trim()}
                >
                  Publicar
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {posts.map((post) => (
        <Card key={post.id} className="p-4">
          <div className="flex items-start gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback>
                {post.author.name.split(' ').map(part => part[0]).join('').toUpperCase().substring(0, 2)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{post.author.name}</span>
                    {renderTierBadge(post.author.tier)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(post.date), 'PPp')}
                  </p>
                </div>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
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
              
              <p className="mt-2 whitespace-pre-wrap">{post.content}</p>
              
              <div className="flex items-center gap-4 mt-4">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-muted-foreground flex items-center gap-1"
                  onClick={() => handleLikePost(post.id)}
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>{post.likes > 0 ? post.likes : ''}</span>
                </Button>
                
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-muted-foreground flex items-center gap-1"
                  onClick={() => toggleExpandComments(post.id)}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>{post.comments && post.comments.length > 0 ? post.comments.length : ''}</span>
                </Button>
              </div>
              
              {expandedComments[post.id] && (
                <div className="mt-4 space-y-4">
                  <Separator />
                  
                  {post.comments && post.comments.length > 0 && (
                    <div className="space-y-4">
                      {post.comments.map((comment) => (
                        <div key={comment.id} className="flex gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-xs">
                              {comment.author.name.split(' ').map(part => part[0]).join('').toUpperCase().substring(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="bg-muted p-2 rounded-md">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-sm">{comment.author.name}</span>
                                  {renderTierBadge(comment.author.tier, "xs")}
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(comment.date), 'Pp')}
                                </span>
                              </div>
                              <p className="text-sm mt-1">{comment.content}</p>
                            </div>
                            
                            <div className="flex items-center gap-2 mt-1 ml-1">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-6 px-1 text-xs text-muted-foreground"
                                onClick={() => handleLikeComment(post.id, comment.id)}
                              >
                                <ThumbsUp className="h-3 w-3 mr-1" />
                                <span>{comment.likes > 0 ? comment.likes : ''}</span>
                              </Button>
                              
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-6 px-1 text-xs text-muted-foreground"
                                onClick={() => toggleReplyInput(post.id, comment.id)}
                              >
                                Responder
                              </Button>
                            </div>
                            
                            {/* Reply input */}
                            {replyInputs[`${post.id}-${comment.id}`] && (
                              <div className="mt-2 flex items-end gap-2">
                                <Textarea
                                  value={replyInputs[`${post.id}-${comment.id}`]}
                                  onChange={(e) => handleReplyInputChange(post.id, comment.id, e.target.value)}
                                  placeholder="Escreva uma resposta..."
                                  className="min-h-[60px] text-sm"
                                />
                                <Button 
                                  size="icon" 
                                  className="h-8 w-8"
                                  onClick={() => handleReplyToComment(post.id, comment.id)}
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                            
                            {/* Replies */}
                            {comment.replies && comment.replies.length > 0 && (
                              <div className="ml-4 mt-2 space-y-2">
                                {comment.replies.map((reply) => (
                                  <div key={reply.id} className="flex gap-2">
                                    <Avatar className="h-5 w-5">
                                      <AvatarFallback className="text-[10px]">
                                        {reply.author.name.split(' ').map(part => part[0]).join('').toUpperCase().substring(0, 2)}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                      <div className="bg-muted p-2 rounded-md">
                                        <div className="flex justify-between items-start">
                                          <div className="flex items-center gap-1">
                                            <span className="font-semibold text-xs">{reply.author.name}</span>
                                            {renderTierBadge(reply.author.tier, "xs")}
                                          </div>
                                          <span className="text-xs text-muted-foreground">
                                            {format(new Date(reply.date), 'Pp')}
                                          </span>
                                        </div>
                                        <p className="text-xs mt-1">{reply.content}</p>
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
                    <Avatar className="h-6 w-6 relative">
                      <AvatarFallback className="text-xs">{userInitials}</AvatarFallback>
                      {userData?.emoji && (
                        <div className="absolute bottom-0 right-0 text-[8px]">
                          {userData.emoji}
                        </div>
                      )}
                    </Avatar>
                    <div className="flex-1 flex gap-2">
                      <Textarea
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => handleCommentInputChange(post.id, e.target.value)}
                        placeholder="Escreva um comentário..."
                        className="min-h-[60px] text-sm"
                      />
                      <Button 
                        size="icon" 
                        className="h-8 w-8"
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
