
import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ThumbsUp, MessageCircle, Flag, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Post, Comment } from "./types";
import { getTierBadge } from "./utils";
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
  const [showComments, setShowComments] = useState<{ [key: number]: boolean }>({});

  const handlePostSubmit = () => {
    if (newPost.trim().length === 0) {
      toast({
        title: "Publicação vazia",
        description: "Por favor, escreva algo para publicar.",
      });
      return;
    }

    if (newPost.length > 280) {
      toast({
        title: "Texto muito longo",
        description: "Sua publicação deve ter no máximo 280 caracteres.",
      });
      return;
    }

    onAddPost(newPost);
    setNewPost("");
    
    toast({
      title: "Post publicado!",
      description: "Sua publicação foi enviada com sucesso.",
    });
  };

  const handleCommentSubmit = (postId: number) => {
    const content = commentInputs[postId];
    
    if (!content || content.trim().length === 0) {
      toast({
        title: "Comentário vazio",
        description: "Por favor, escreva algo para comentar.",
      });
      return;
    }

    onAddComment(postId, content);
    setCommentInputs(prev => ({...prev, [postId]: ""}));
    
    toast({
      title: "Comentário publicado!",
      description: "Seu comentário foi enviado com sucesso.",
    });
  };

  const handleReplySubmit = (postId: number, commentId: number) => {
    const key = `${postId}-${commentId}`;
    const content = replyInputs[key];
    
    if (!content || content.trim().length === 0) {
      toast({
        title: "Resposta vazia",
        description: "Por favor, escreva algo para responder.",
      });
      return;
    }

    onReplyToComment(postId, commentId, content);
    setReplyInputs(prev => ({...prev, [key]: ""}));
    
    toast({
      title: "Resposta publicada!",
      description: "Sua resposta foi enviada com sucesso.",
    });
  };

  const toggleComments = (postId: number) => {
    setShowComments(prev => ({...prev, [postId]: !prev[postId]}));
  };

  const handleReport = (postId: number) => {
    onReportPost(postId);
    toast({
      title: "Post reportado",
      description: "Obrigado por ajudar a manter nossa comunidade. Vamos analisar o conteúdo.",
    });
  };

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Avatar className="h-10 w-10 relative">
              <AvatarFallback>{userInitials}</AvatarFallback>
              {userData?.emoji && (
                <div className="absolute bottom-0 right-0 bg-background rounded-full w-4 h-4 flex items-center justify-center text-[8px] border border-border">
                  {userData.emoji}
                </div>
              )}
            </Avatar>
            <div className="flex-1">
              <Textarea
                placeholder="Compartilhe uma ideia ou pergunta (máx. 280 caracteres)..."
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                className="resize-none mb-2"
                maxLength={280}
              />
              <div className="flex justify-between items-center">
                <span className={`text-xs ${newPost.length > 280 ? "text-red-500" : "text-muted-foreground"}`}>
                  {newPost.length}/280
                </span>
                <Button onClick={handlePostSubmit}>
                  <Send className="mr-2 h-4 w-4" />
                  Publicar
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {posts.map((post) => (
        <Card key={post.id} className="p-4">
          <div className="flex items-start gap-3 mb-3">
            <Avatar>
              <AvatarImage src={post.author.avatar} alt={post.author.name} />
              <AvatarFallback>{post.author.name.substring(0, 2)}</AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-medium">{post.author.name}</h3>
                {post.author.tier && (
                  <Badge variant="outline" className={`text-xs px-1 py-0 h-5 ${getTierBadge(post.author.tier).className}`}>
                    {getTierBadge(post.author.tier).label}
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground">• {post.author.points || 0} pontos</span>
              </div>
              <p className="text-xs text-muted-foreground">{post.date}</p>
            </div>
          </div>
                
          <p className="text-sm mb-3">{post.content}</p>
                
          {post.tags && (
            <div className="flex flex-wrap gap-2 mb-3">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
                
          <Separator className="my-3" />
                
          <div className="flex justify-between">
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs flex items-center gap-1 text-muted-foreground"
              onClick={() => onLikePost(post.id)}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              {post.likes || 0}
            </Button>
                  
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs flex items-center gap-1 text-muted-foreground"
              onClick={() => toggleComments(post.id)}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {post.comments?.length || 0}
            </Button>

            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs flex items-center gap-1 text-muted-foreground"
              onClick={() => handleReport(post.id)}
            >
              <Flag className="h-3.5 w-3.5" />
              Reportar
            </Button>
          </div>

          {showComments[post.id] && (
            <div className="mt-4 space-y-4">
              <Separator />
              
              {post.comments && post.comments.length > 0 && (
                <div className="space-y-4 mt-3">
                  {post.comments.map((comment) => (
                    <div key={comment.id} className="pl-4 border-l-2 border-muted">
                      <div className="flex items-start gap-2 mb-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={comment.author.avatar} alt={comment.author.name} />
                          <AvatarFallback className="text-xs">{comment.author.name.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{comment.author.name}</span>
                            {comment.author.tier && (
                              <Badge variant="outline" className={`text-xs px-1 py-0 h-4 ${getTierBadge(comment.author.tier).className}`}>
                                {getTierBadge(comment.author.tier).label}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm">{comment.content}</p>
                          <div className="flex gap-4 mt-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-6 text-xs flex items-center gap-1 text-muted-foreground"
                              onClick={() => onLikeComment(post.id, comment.id)}
                            >
                              <ThumbsUp className="h-3 w-3" />
                              {comment.likes || 0}
                            </Button>
                            
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-6 text-xs flex items-center gap-1 text-muted-foreground"
                              onClick={() => {
                                const key = `${post.id}-${comment.id}-reply`;
                                setReplyInputs(prev => ({...prev, [key]: !prev[key] ? " " : ""}));
                              }}
                            >
                              Responder
                            </Button>
                          </div>
                          
                          {replyInputs[`${post.id}-${comment.id}-reply`] && (
                            <div className="mt-2 flex gap-2">
                              <Textarea
                                placeholder="Escreva uma resposta..."
                                value={replyInputs[`${post.id}-${comment.id}`] || ""}
                                onChange={(e) => setReplyInputs(prev => ({...prev, [`${post.id}-${comment.id}`]: e.target.value}))}
                                className="resize-none text-xs min-h-[60px]"
                              />
                              <Button 
                                size="sm" 
                                onClick={() => handleReplySubmit(post.id, comment.id)}
                                className="h-8"
                              >
                                <Send className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                          
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="ml-4 mt-2 space-y-2">
                              {comment.replies.map((reply, index) => (
                                <div key={index} className="pl-2 border-l border-muted">
                                  <div className="flex items-start gap-2">
                                    <Avatar className="h-5 w-5">
                                      <AvatarImage src={reply.author.avatar} alt={reply.author.name} />
                                      <AvatarFallback className="text-[10px]">{reply.author.name.substring(0, 2)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <div className="flex items-center gap-1">
                                        <span className="font-medium text-xs">{reply.author.name}</span>
                                        {reply.author.tier && (
                                          <Badge variant="outline" className={`text-[10px] px-1 py-0 h-3 ${getTierBadge(reply.author.tier).className}`}>
                                            {getTierBadge(reply.author.tier).label}
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="text-xs">{reply.content}</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="flex gap-2 mt-2">
                <Avatar className="h-6 w-6 relative">
                  <AvatarFallback className="text-xs">{userInitials}</AvatarFallback>
                  {userData?.emoji && (
                    <div className="absolute bottom-0 right-0 bg-background rounded-full w-2.5 h-2.5 flex items-center justify-center text-[6px] border border-border">
                      {userData.emoji}
                    </div>
                  )}
                </Avatar>
                <div className="flex-1 flex gap-2">
                  <Textarea
                    placeholder="Escreva um comentário..."
                    value={commentInputs[post.id] || ""}
                    onChange={(e) => setCommentInputs(prev => ({...prev, [post.id]: e.target.value}))}
                    className="resize-none text-xs min-h-[60px]"
                  />
                  <Button 
                    size="sm" 
                    onClick={() => handleCommentSubmit(post.id)}
                    className="h-8"
                  >
                    <Send className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
};
